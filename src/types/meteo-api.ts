import type { MeteoDateString, MeteoDateTime, MeteoWeatherCodes } from "@/types/string-types";

/**
 * UI representation of an Hourly forecast record
 */
export interface ForecastItem {
	time: MeteoDateTime;
	isDay: boolean;
	label: string;

	feelsLikeTemp: number;
	precipPercent: number;
	uvIndex: number;
	code: MeteoWeatherCodes;
}

export interface DailyWeatherFields {
	/** @example "7:17am" */
	sunrise: string;
	/** @example "6:30pm" */
	sunset: string;

	/**
	 * Total rain/shower fall in inches
	 * @example 0.35 // "0.35in"
	 */
	rain_in_total: number;

	/**
	 * Snowfall in inches
	 * @example 0.35 // "0.35in"
	 */
	snowfall_in_total: number;

	/** @example "-14 - 32" */
	temp_range: string;
}

export interface CurrentWeatherFields extends ForecastItem {
	realTemp: number;
	humidity: number;

	windSpeed: number;
	windDir: string;
}

export interface OpenMeteoUnits {
	temperature: string;
	windSpeed: string;
	precipitation: string;
}

export interface OpenMeteoResult {
	current: CurrentWeatherFields;
	forecast: ForecastItem[];

	day: DailyWeatherFields;
	timezone?: string;

	units: OpenMeteoUnits;

	error?: null;
}

export interface OpenMeteoError {
	error: string;
}

/**
 * Internal interface for the raw API response shape
 */
export interface MeteoRawResponse {
	timezone: string;

	current_units: {
		apparent_temperature: string;
		wind_speed_10m: string;
		/**
		 * @example "inch"
		 * @example "mm"
		 */
		precipitation: string;
	};

	current: {
		time: MeteoDateTime;
		is_day: boolean;
		uv_index: number;
		temperature_2m: number;
		relative_humidity_2m: number;
		wind_speed_10m: number;
		wind_direction_10m: number;
		apparent_temperature: number;
		precipitation: number;
		weather_code: MeteoWeatherCodes;
	};

	daily: {
		/**
		 * @example "2026-12-06"
		 */
		time: MeteoDateString[];
		/**
		 * @example "2026-12-06T07:07"
		 */
		sunrise: MeteoDateTime[];
		/**
		 * @example "2026-12-06T16:18"
		 */
		sunset: MeteoDateTime[];

		/**
		 * Total projected snowfall, in CM
		 *
		 * @example 0.73 // "0.73cm"
		 */
		snowfall_sum: number[];

		/**
		 * Total projected rainfall, in mm
		 *
		 * @example 0.73 // "0.73mm"
		 */
		rain_sum: number[];

		/**
		 * Total projected rain showers, in mm
		 *
		 * @example 0.73 // "0.73mm"
		 */
		showers_sum: number[];

		/**
		 * Total precipitation for the Day
		 *
		 * @example 0.89 // 0.89in
		 */
		precipitation_sum: number[];

		/**
		 * @example 45.0 // 45 degrees F
		 */
		temperature_2m_max: number[];

		/**
		 * @example 45.0 // 45 degrees F
		 */
		temperature_2m_min: number[];
	};

	hourly: {
		/**
		 * @example 2026-12-06T01:00"
		 */
		time: MeteoDateTime[];

		/**
		 * @example 1 // Daytime
		 */
		is_day: boolean[];
		uv_index: number[];
		apparent_temperature: number[];

		/**
		 * 0-100, probability percent of rain/snow
		 *
		 * @example 49 // 49% chance of rain/snow
		 */
		precipitation_probability: number[];

		/**
		 * Estimated amount of rain/snow, in
		 * the requested unit
		 *
		 * @example 0.035 // 0.035in of rain/snow
		 */
		precipitation: number[];

		weather_code: MeteoWeatherCodes[];
	};
}
