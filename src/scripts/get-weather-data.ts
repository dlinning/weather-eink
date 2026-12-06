import { WindDirectionToString } from "@/mappers/wind-direction-to-string";
import type { IGeoData } from "@/types/app-ctx";
import type {
	CurrentWeatherFields,
	DailyWeatherFields,
	ForecastItem,
	MeteoRawResponse,
	OpenMeteoError,
	OpenMeteoResult
} from "@/types/meteo-api";
import type { MeteoDateString, MeteoDateTime, MeteoWeatherCodes } from "@/types/string-types";
import { GetFromCache, StoreToCache } from "./cache";
import { DateTimeToHourLabel, FormatDateStringToLocalAmPm } from "./helpers";

/**
 * Fetches weather data from OpenMeteo and updates the sensor state.
 *
 * @param latitude Latitude to query (default is a hard‑coded location).
 * @param longitude Longitude to query (default is a hard‑coded location).
 * @returns Resolves with structured data, an error object, or null.
 */
export async function FetchOpenMeteoWeather({
	longitude,
	latitude
}: IGeoData): Promise<OpenMeteoResult | OpenMeteoError | null> {
	const url = "https://api.open-meteo.com/v1/forecast";
	const params = new URLSearchParams({
		latitude,
		longitude,
		hourly:
			"is_day,apparent_temperature,precipitation_probability,precipitation,uv_index,weather_code",
		current:
			"is_day,temperature_2m,precipitation,apparent_temperature,wind_speed_10m,wind_direction_10m,relative_humidity_2m,precipitation,weather_code,uv_index",
		daily: "sunrise,sunset,rain_sum,showers_sum,snowfall_sum,temperature_2m_max,temperature_2m_min",
		// Get the client's timezone
		timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
		forecast_days: "2",
		wind_speed_unit: "mph",
		temperature_unit: "fahrenheit",
		precipitation_unit: "inch"
	});

	try {
		const response = await fetch(`${url}?${params.toString()}`, {
			// Only wait 1000ms
			signal: AbortSignal.timeout(1_000)
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.info(`Response body: ${errorText}`);
			return { error: `API issue: ${response.status}` };
		}

		const data: MeteoRawResponse = await response.json();

		if (!data.current) {
			// No data returned
			return null;
		}

		// --- Load "Current" data ---
		const current = data.current;

		// programmimng
		const currentHourString = current.time.replace(/T(\d+):\d\d$/, "T$1:00") as MeteoDateTime;

		// --- Update Hourly forecast ---
		const hourly = data.hourly;
		const hourlyForecast: ForecastItem[] = [];
		const nowHourlyIdx = hourly.time.indexOf(currentHourString);

		for (let i = 0; i < hourly.time.length; i++) {
			// Earlier than "current" data, skip
			if (i <= nowHourlyIdx) {
				continue;
			}

			hourlyForecast.push({
				time: hourly.time[i]! as MeteoDateTime,
				isDay: hourly.is_day[i],
				// Force to Zulu, since it comes in as "YYYY-MM-DDTHH:MM" without timezone
				// data
				label: DateTimeToHourLabel(hourly.time[i]!),
				feelsLikeTemp: Math.round(hourly.apparent_temperature[i]!),
				precipPercent: Math.round(hourly.precipitation_probability[i]!),
				uvIndex: Math.round(hourly.uv_index[i]),
				code: (hourly.weather_code[i] ?? "0").toString() as MeteoWeatherCodes
			});

			// Only take first 12 hours
			if (hourlyForecast.length >= 12) {
				break;
			}
		}

		//#region Build "current" data
		const currentAttrs: CurrentWeatherFields = {
			label: "now", // Helps with typing
			code: current.weather_code ?? "0",
			time: current.time,
			isDay: current.is_day,
			//
			uvIndex: Math.round(current.uv_index),
			realTemp: Math.round(current.temperature_2m),
			humidity: Math.round(current.relative_humidity_2m),
			windSpeed: Math.round(current.wind_speed_10m),
			windDir: WindDirectionToString(current.wind_direction_10m),
			feelsLikeTemp: Math.round(current.apparent_temperature),
			precipPercent: 0
		};

		if (nowHourlyIdx >= 0) {
			// The "current" object doesn't have precip percent, so we need
			// to pull it from the hourly
			currentAttrs.precipPercent = Math.round(hourly.precipitation_probability[nowHourlyIdx]);
		}
		//#endregion

		//#region Daily weather
		const dailyData = data.daily;
		const currentDayString = current.time.split("T")[0] as MeteoDateString;

		const dailyInfoIdx = dailyData.time.indexOf(currentDayString);

		const combinedRain = dailyData.rain_sum[dailyInfoIdx] + dailyData.showers_sum[dailyInfoIdx];

		const dailyAttrs: DailyWeatherFields = {
			sunrise: FormatDateStringToLocalAmPm(dailyData.sunrise[dailyInfoIdx]),
			sunset: FormatDateStringToLocalAmPm(dailyData.sunset[dailyInfoIdx]),
			// Convert rain and snow to IN
			rain_in_total: Number((combinedRain / 25.4).toFixed(2)),
			snowfall_in_total: Number((dailyData.snowfall_sum[dailyInfoIdx] / 2.54).toFixed(2)),
			//
			temp_range: `${Math.round(dailyData.temperature_2m_min[dailyInfoIdx])} - ${Math.round(dailyData.temperature_2m_max[dailyInfoIdx])}`
		};
		//#endregion

		var asResult: OpenMeteoResult = {
			current: currentAttrs,
			forecast: hourlyForecast,
			day: dailyAttrs,
			timezone: data.timezone,
			units: {
				temperature: data.current_units.apparent_temperature,
				precipitation: data.current_units.precipitation == "mm" ? "mm" : "in",
				windSpeed: data.current_units.wind_speed_10m
			}
		};

		// Cache for future loads
		StoreToCache("last-weather", asResult);

		return asResult;
	} catch (e) {
		if ((e as Error).name == "TimeoutError") {
			console.log("Timed out, returning cached");
			// Just used the cached value, since we timed out
			return GetFromCache("last-weather");
		}
		console.log("Error", e);
		return { error: "API not available" };
	}
}

/**
 * Converts a Date to "HH:MM"
 */
export function formatHoursMinutes(date: Date): string {
	const hours = date.getHours();
	const minutes = date.getMinutes();
	const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;

	return `${displayHours}:${minutes.toString().padStart(2, "0")}`;
}
