import WeatherConditionIcon from "@/Components/ConditionIcon";
import { useApi } from "@/Contexts/ApiContext";
import styles from "./PrimaryForecast.module.scss";

const PrimaryForecast_Main = () => {
	//#region Context / Hooks Grabbing
	const { data } = useApi();
	//#endregion Context / Hooks Grabbing

	//#region Returns
	if (data == null || data.current == undefined) {
		return null;
	}
	const { current, day, units } = data;

	return (
		<div className={`${styles.summary} flex-row mb aic`}>
			<WeatherConditionIcon codeAndDay={current} className={styles.summaryIcon} />

			<div className={`${styles.summaryValues} flex-col mb`}>
				<div className="flex-col aic">
					<b className={styles.feelsLike}>
						{current.feelsLikeTemp}
						<span className={styles.smallUnit}>{units.temperature}</span>
					</b>

					<div className="flex-row mb">
						<span className={styles.tempRange}>
							{day.temp_range}
							<span className={styles.smallUnit}>{units.temperature}</span>
						</span>
					</div>
				</div>
			</div>
		</div>
	);
	//#endregion Returns
};

export default PrimaryForecast_Main;
