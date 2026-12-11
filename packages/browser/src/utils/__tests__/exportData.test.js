import exportData from '../exportData';
import { search } from '../../apis';

jest.mock('../../apis', () => ({
	search: jest.fn(),
}));

describe('exportData', () => {
	beforeEach(() => {
		jest.resetAllMocks();
	});

	test('stops without extra request or crash when ES 8 filtered query returns fewer hits than chunkInfo.total', async () => {
		search
			.mockResolvedValueOnce({
				hits: {
					total: { value: 2, relation: 'eq' },
					hits: [
						{ _id: '1', _source: { title: 'A' }, sort: [0] },
						{ _id: '2', _source: { title: 'B' }, sort: [1] },
					],
				},
			})
			.mockResolvedValueOnce({
				hits: {
					total: { value: 2, relation: 'eq' },
					hits: [],
				},
			});

		const result = await exportData(
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			{ query: { term: { genre: 'sci-fi' } } },
			{ total: 10 },
			'',
		);

		expect(search).toHaveBeenCalledTimes(1);
		expect(result).toEqual({
			data: [
				{ _id: '1', title: 'A' },
				{ _id: '2', title: 'B' },
			],
			searchAfter: [1],
		});
	});

	test('handles zero matching hits without throwing TypeError', async () => {
		search.mockResolvedValueOnce({
			hits: {
				total: { value: 0, relation: 'eq' },
				hits: [],
			},
		});

		const result = await exportData(
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			{ query: { term: { genre: 'none' } } },
			{ total: 5 },
			'',
		);

		expect(result).toEqual({
			data: [],
			searchAfter: undefined,
		});
	});

	test('paginates across multiple pages using search_after until chunk total is reached', async () => {
		search
			.mockResolvedValueOnce({
				hits: {
					total: { value: 3, relation: 'eq' },
					hits: [
						{ _id: '1', _source: { title: 'A' }, sort: [0] },
						{ _id: '2', _source: { title: 'B' }, sort: [1] },
					],
				},
			})
			.mockResolvedValueOnce({
				hits: {
					total: { value: 3, relation: 'eq' },
					hits: [{ _id: '3', _source: { title: 'C' }, sort: [2] }],
				},
			});

		const result = await exportData(
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			{ query: { match_all: {} } },
			{ total: 3 },
			'',
		);

		expect(search).toHaveBeenCalledTimes(2);
		expect(search).toHaveBeenNthCalledWith(
			2,
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			expect.objectContaining({ search_after: [1] }),
		);
		expect(result).toEqual({
			data: [
				{ _id: '1', title: 'A' },
				{ _id: '2', title: 'B' },
				{ _id: '3', title: 'C' },
			],
			searchAfter: [2],
		});
	});

	test('resets accumulated state after a search error so subsequent exports are clean', async () => {
		const errorSpy = jest
			.spyOn(console, 'error')
			.mockImplementation(() => {});

		search
			.mockResolvedValueOnce({
				hits: {
					total: { value: 5, relation: 'eq' },
					hits: [
						{
							_id: 'stale',
							_source: { title: 'Stale' },
							sort: [0],
						},
					],
				},
			})
			.mockRejectedValueOnce(new Error('network failure'));

		await exportData(
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			null,
			{ total: 5 },
			'',
		);

		search.mockResolvedValueOnce({
			hits: {
				total: { value: 1, relation: 'eq' },
				hits: [
					{ _id: 'fresh', _source: { title: 'Fresh' }, sort: [0] },
				],
			},
		});

		const nextResult = await exportData(
			'movies',
			'_doc',
			'http://localhost:9200',
			8,
			null,
			{ total: 1 },
			'',
		);

		errorSpy.mockRestore();

		expect(nextResult).toEqual({
			data: [{ _id: 'fresh', title: 'Fresh' }],
			searchAfter: [0],
		});
	});
});
