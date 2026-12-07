import ForecastAlerts from "@/Components/Alerts";
import ForecastTileList from "@/Components/ForecastTile/ForecastTileList";
import PrimaryForecast from "@/Components/PrimaryForecast";
import styles from "./MainLayout.module.scss";

const MainLayout = () => {
	return (
		<div className={styles.main}>
			<ForecastAlerts />

			<PrimaryForecast />

			<ForecastTileList />
		</div>
	);
};

export default MainLayout;
