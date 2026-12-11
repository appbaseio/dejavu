// converts elasticsearch date format to moment format
const dateFormatMap = {
	'YYYY/MM/DD': 'YYYY/MM/DD',
	basic_date: 'YYYYMMDD',
	date: 'YYYY-MM-DD',
	epoch_millis: 'x',
	epoch_second: 'X',
	basic_date_time_no_millis: 'YYYYMMDDTHHmmssZ',
	date_time_no_millis: 'YYYY-MM-DDTHH:mm:ss[Z]',
	basic_date_time: 'YYYYMMDDTHHmmss.SSSZ',
	date_time: 'YYYY-MM-DDTHH:mm:ss.SSSZ',
	basic_time: 'HHmmss.SSSZ',
	basic_time_no_millis: 'HHmmssZ',
	strict_date_optional_time: 'YYYYMMDD',
	date_hour_minute_second: 'YYYY-MM-DDTHH:mm:ss',
	strict_date_hour_minute_second: 'YYYY-MM-DDTHH:mm:ss',
};

const convertEsDateFormat = format =>
	format.replace(
		/'([^']*)'|\[[^\]]*\]|(y+|u+|d+|E+)/g,
		(match, quoted, token) => {
			if (quoted !== undefined) {
				return quoted === '' ? "'" : `[${quoted}]`;
			}
			if (!token) {
				return match;
			}
			if (token[0] === 'y' || token[0] === 'u') {
				return 'Y'.repeat(token.length);
			}
			if (token === 'd' || token === 'dd') {
				return 'D'.repeat(token.length);
			}
			if (token[0] === 'E') {
				return token.length >= 4 ? 'dddd' : 'ddd';
			}
			return match;
		},
	);

const getDateFormat = format => {
	if (!format) {
		return format;
	}
	let momentFormat = format;
	if (format.indexOf('||') > -1) {
		const formats = format.split('||');
		const availableFormat = formats.find(
			dateFormat => dateFormatMap[dateFormat],
		);
		if (availableFormat) {
			momentFormat = dateFormatMap[availableFormat];
		} else {
			momentFormat = convertEsDateFormat(formats[0]);
		}
	} else {
		momentFormat = dateFormatMap[format] || convertEsDateFormat(format);
	}

	return momentFormat;
};

export { dateFormatMap };
export default getDateFormat;
