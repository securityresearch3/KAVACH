// Kavach: dedicated "City weather" page (opened from the menu bar or the Dashboard card).
import WeatherWidget from '../components/WeatherWidget.jsx';

export default function CityWeatherPage() {
  return (
    <main style={{ padding: 20, maxWidth: 980, margin: '0 auto' }}>
      <WeatherWidget variant="full" />
    </main>
  );
}
