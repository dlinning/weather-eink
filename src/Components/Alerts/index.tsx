import { useApi } from "@/Contexts/ApiContext";
import { UvIndexToLabel } from "@/mappers/uv-index-to-label";
import { DateTimeToHourLabel } from "@/scripts/helpers";
import { CodeToConditionName } from "@/types/string-types";
import { useMemo } from "preact/compat";
import styles from "./Alerts.module.scss";

const ForecastAlerts = () => {
	//#region Context / Hooks Grabbing
	const { data } = useApi();
	//#endregion Context / Hooks Grabbing

	//#region State
	const alerts = useMemo<string[]>(() => {
		if (data?.current == undefined) {
			return [];
		}
		let alertTexts: string[] = [];

		const { current, day } = data;

		//#region Weather Code alerts
		const weatherCodeNames: Map<string, number> = new Map();
		let highestUv = 0;

		// Weather code checks
		for (const hour of data.forecast) {
			if (hour.uvIndex > highestUv) {
				highestUv = hour.uvIndex;
			}

			const conditionName = CodeToConditionName(hour.code);

			weatherCodeNames.set(conditionName, (weatherCodeNames.get(conditionName) ?? 0) + 1);
		}

		// Only show the most common Condition
		let maxCodeVal = 0;
		let maxCodeName = "";
		for (const [key, val] of weatherCodeNames) {
			if (val > maxCodeVal) {
				maxCodeName = key;
				maxCodeVal = val;
			}
		}
		if (maxCodeName.length > 0) {
			alertTexts.push(maxCodeName);
		}
		//#endregion

		//#region Precipitation timing
		const precipStart = data.forecast.find((f) => f.precipPercent > 10);
		if (precipStart != null) {
			const startTimeString = DateTimeToHourLabel(precipStart.time);

			let startLabel = startTimeString;

			if (current.precipPercent >= 10) {
				// Some trickery to see if it's currently raining,
				// and if so, use "now" relative timing
				const precipStartTs = new Date(precipStart.time);
				precipStartTs.setMinutes(precipStartTs.getMinutes() - 60);
				if (precipStartTs < new Date()) {
					startLabel = "now";
				}
			}

			// Find end time
			const precipEnd = data.forecast.findLast((f) => f.precipPercent > 5);
			const endLabel = precipEnd == null ? null : DateTimeToHourLabel(precipEnd.time);

			let message = `at ${startLabel}`;
			if (startLabel == "now") {
				message = `until ${endLabel}`;
			} else if (startTimeString != endLabel) {
				message = `${startLabel} to ${endLabel}`;
			}

			const precipType = day.snowfall_in_total >= 0.01 ? "Snow" : "Rain";
			alertTexts.push(`${precipType} ${message}`);
		}
		//#endregion

		// Snowfall total
		if (day.snowfall_in_total > 0.02) {
			alertTexts.push(`${day.snowfall_in_total}" Snowfall`);
		}

		// Rain total
		if (day.rain_in_total > 0.02) {
			alertTexts.push(`${day.rain_in_total}" Rain`);
		}

		// Current wind speed
		if (data.current.windSpeed >= 8) {
			alertTexts.push("Windy");
		}

		if (highestUv >= 3) {
			alertTexts.push(`${UvIndexToLabel(highestUv)} UV`);
		}

		return alertTexts;
	}, [data]);

	const clockTime = useMemo<string>(() => {
		return new Intl.DateTimeFormat("en-US", {
			timeStyle: "short" // "12:04 PM"
		})
			.format(new Date())
			.split(" ")[0];
	}, []);
	//#endregion

	//#region Returns
	return (
		<div className={styles.headerBar}>
			<div className={styles.alertsWrap}>
				{alerts.map((alert, index) => {
					return (
						<div key={index} className={styles.alert}>
							{alert}
						</div>
					);
				})}
			</div>
			<span className={styles.sunriseSunset}>
				{data?.day.sunrise} - {data?.day.sunset}
			</span>
			<div class={styles.clock}>
				<span>{clockTime}</span>
			</div>
		</div>
	);
	//#endregion Returns
};

export default ForecastAlerts;
