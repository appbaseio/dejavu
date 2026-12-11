import { getOnlySource } from '../index';

describe('getOnlySource', () => {
	test('strips Elasticsearch hit metadata fields including _ignored', () => {
		const hit = {
			_id: 'Os9RwXEBSqVr35TmEzDZ',
			_index: 'test_index',
			_type: '_doc',
			_score: 1,
			_click_id: 0,
			_ignored: ['description.keyword'],
			highlight: { description: ['<em>hello</em>'] },
			sort: [1],
			description: 'hello',
			count: 42,
		};

		expect(getOnlySource(hit)).toEqual({
			description: 'hello',
			count: 42,
		});
	});

	test('preserves normal document fields when no metadata is present', () => {
		const doc = {
			title: 'Dejavu',
			tags: ['search', 'ui'],
		};

		expect(getOnlySource(doc)).toEqual({
			title: 'Dejavu',
			tags: ['search', 'ui'],
		});
	});
});
