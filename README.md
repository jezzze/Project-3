# Project-3

**Author(s):** Jesse Mitronen

## Project plan

### Project idea

Idea for this project was to make a site where you can see live timings of incoming trains from a station you want, paired with visual insights and a map of the selected station.

### Planned features

- **Live Station Selector:** Automatically fetches and populates all active Finnish passenger railway stations from the Digitraffic metadata API, defaulting to Helsinki.
- **Real-Time Timetable Schedule:** Displays upcoming train movements with scheduled times, live estimate adjustments, track numbers, and clear status badges (On time, Delayed, Cancelled).
- **Custom Instant Search & Filter:** Allows users to filter the active station's train list in real time by typing train numbers/lines (e.g., `IC 23`, `P`), categories, destinations, or track numbers.
- **Interactive Station Map & Live Charts:** Displays the selected station on an OpenFreeMap vector map via MapLibre GL JS alongside Chart.js breakdowns for punctuality and train categories, with a toggleable insights panel.

### Wireframe / sketch

![Wireframe](img/wireframe.png)

## Web links

- **Published application:** https://jezzze.github.io/Project-3/
- **GitHub repository:** https://github.com/jezzze/Project-3

## About the application

**Live Commuter Traffic App** is a web application designed for railway passengers in Finland to check real-time train schedules. Upgrading the earlier native `XMLHttpRequest` version, it integrates with the official Fintraffic Digitraffic open REST API using **Axios** and **jQuery** for DOM manipulation and event handling, while visualizing station locations with **MapLibre GL JS / OpenFreeMap** and live schedule statistics with **Chart.js**.

## Technologies

- **HTML5 & CSS3:** Page structure, responsive grid layout, and transit-inspired styling.
- **JavaScript (ES6+):** Data transformation, filtering, sorting, and application state management.
- **jQuery:** DOM selection, dynamic table/dropdown updates, event binding, and smooth panel toggling.
- **Axios:** Promise-based HTTP requests (`async/await`) with query parameters to the Digitraffic API.
- **Chart.js:** Live doughnut chart for punctuality and bar chart for train categories.
- **MapLibre GL JS & OpenFreeMap:** Interactive station map centered on station coordinates without requiring an API key.
- **Fintraffic Digitraffic API:** Live JSON data source for Finnish railway traffic and station metadata.

## How to use the application

1. Open the published application using the link above or run it through a local web server (such as VS Code Live Server).
2. Select your desired train station from the dropdown menu at the top.
3. View the interactive station map, live charts, and real-time timetable of trains.
4. Use the **Custom Filter** input field to instantly search for a specific train number, line letter, destination, or track (the charts update automatically with the filter).
5. Click **Refresh Data** to pull the latest schedule updates, or click **Toggle Map & Charts** to show or hide the visual insights panel.

## Running the application locally

1. Clone or download this repository to your computer.
2. Open the project folder in your editor (such as VS Code).
3. Serve the project with a local development server (for example, **Open with Live Server** in VS Code) so external API and map requests run over `http://`.

## Screenshots

![Screenshot of the application](img/screenshot.png)

## Known issues / limitations

- Opening `index.html` directly via `file://` instead of a local HTTP server can restrict external API or map requests in some browsers.

## Self-assessment and learning reflection

- **What did I succeed in?** I upgraded the AJAX train timetable app to use Axios for cleaner API requests, jQuery for DOM manipulation and UI interactions, Chart.js for live schedule charts, and MapLibre GL JS with OpenFreeMap for station location mapping.
- **What was challenging?** Handling nested Digitraffic timetable data alongside dynamic chart updates, fixing table refresh flicker, and switching map tile providers when raster/keyed tiles caused blocks or API-key watermarks.
- **What would I improve if I had more time?** I would add a modal or expandable row showing the full stop-by-stop route history for a selected train, as well as optional auto-refresh intervals.
- **What did I learn about HTML, CSS, JavaScript and DOM scripting?** I learned how to combine external libraries cleanly—using Axios for requests, jQuery for DOM/event handling, Chart.js for reactive charts, and MapLibre GL JS for map cameras and markers—while keeping the UI responsive across screen sizes.
- **What remained unclear or what would I like to learn more about?** I would like to explore WebSockets for real-time streaming data connections and learn more about vector map styling in MapLibre.
- **My self-assessed project grade:** **10/10 points**

## Sources and acknowledgements

- [Fintraffic Digitraffic Railway API Documentation](https://www.digitraffic.fi/rautatieliikenne/)
- [OpenFreeMap](https://openfreemap.org/) & [OpenStreetMap](https://www.openstreetmap.org/copyright)
- [jQuery](https://jquery.com/), [Axios](https://axios-http.com/), [Chart.js](https://www.chartjs.org/), and [MapLibre GL JS](https://maplibre.org/)

## License

This project is licensed under the MIT License.

More information about adding a license to a GitHub repository:  
https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/adding-a-license-to-a-repository