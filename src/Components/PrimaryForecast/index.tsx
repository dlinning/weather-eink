import { useApi } from "@/Contexts/ApiContext";
import { UvIndexToLabel } from "@/mappers/uv-index-to-label";
import type { ReactNode } from "preact/compat";
import { useMemo } from "preact/hooks";
import PrimaryForecast_Main from "./DailySummary";
import styles from "./PrimaryForecast.module.scss";

interface ICellProps {
	label: string;
	value: ReactNode;
	unit: string;
}

const PrimaryForecast = () => {
	//#region Context / Hooks Grabbing
	const { data } = useApi();
	//#endregion Context / Hooks Grabbing

	//#region State
	const cells = useMemo<ICellProps[]>(() => {
		if (data?.current == undefined) {
			return [];
		}

		const {
			current,
			units: { windSpeed: windUnits }
		} = data;

		return [
			{
				label: "Precip",
				value: current.precipPercent,
				unit: "%"
			},
			{
				label: `Wind ${current.windDir}`,
				value: current.windSpeed,
				unit: windUnits ?? ""
			},
			{
				label: "Humidity",
				value: current.humidity,
				unit: "%"
			},
			{
				label: "UV Index",
				value: current.uvIndex,
				unit: UvIndexToLabel(current.uvIndex)
			}
		];
	}, [data?.current]);
	//#endregion State

	//#region Returns
	if (data?.current == null) {
		return null;
	}

	return (
		<div className={styles.root}>
			<PrimaryForecast_Main />

			<div className={styles.itemsWrap}>
				{cells.map((cell) => {
					return (
						<div key={cell.label} className={styles.item}>
							<span className={styles.label}>{cell.label}</span>
							<div className={styles.value}>
								<span>{cell.value}</span>
								<span className={styles.unit}>{cell.unit}</span>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
	//#endregion Returns
};

export default PrimaryForecast;
