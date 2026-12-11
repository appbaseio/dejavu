import dayjs from 'dayjs';
import getDateFormat, { dateFormatMap } from '../date';

describe('getDateFormat', () => {
	test('converts Elasticsearch/Java date pattern yyyy-MM-dd HH:mm:ss.SSS to Day.js format', () => {
		const fmt = getDateFormat('yyyy-MM-dd HH:mm:ss.SSS');
		expect(fmt).toBe('YYYY-MM-DD HH:mm:ss.SSS');
		expect(dayjs('2020-08-03 07:54:58.366').format(fmt)).toBe(
			'2020-08-03 07:54:58.366',
		);
	});

	test('converts single-quoted Java literals like T and Z to bracketed literals', () => {
		expect(getDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")).toBe(
			'YYYY-MM-DD[T]HH:mm:ss.SSS[Z]',
		);
	});

	test('falls back to converting the first custom format in ||-separated list', () => {
		expect(getDateFormat('yyyy-MM-dd HH:mm:ss||yyyy-MM-dd')).toBe(
			'YYYY-MM-DD HH:mm:ss',
		);
	});

	test('preserves built-in Elasticsearch format mappings and existing Moment/Day.js formats', () => {
		expect(getDateFormat('date')).toBe(dateFormatMap.date);
		expect(getDateFormat('epoch_millis')).toBe('x');
		expect(getDateFormat('date||epoch_millis')).toBe(dateFormatMap.date);
		expect(getDateFormat('YYYY-MM-DD[T]HH:mm:ss[Z]')).toBe(
			'YYYY-MM-DD[T]HH:mm:ss[Z]',
		);
	});
});
