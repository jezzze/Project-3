
const API_BASE = "https://rata.digitraffic.fi/api/v1";

const digitrafficClient = axios.create({
    baseURL: API_BASE,
    timeout: 12000,
    headers: {
        Accept: "application/json",
        "Digitraffic-User": "VR-Commuter-App/2.0"
    }
});

// Application state
let stationMap = {};        
let stationCoords = {};       
let currentTrainsData = []; 

// Visualization instances
let mapInstance = null;
let stationMarker = null;
let stationPopup = null;
let punctualityChart = null;
let categoryChart = null;

/**
 * Initializes the OpenFreeMap vector map using MapLibre GL JS (no API key required).
 */
function initMap() {
    const defaultLon = 24.9414; // Helsinki Central
    const defaultLat = 60.1719;

    mapInstance = new maplibregl.Map({
        container: "station-map",
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [defaultLon, defaultLat],
        zoom: 13
    });

    mapInstance.addControl(new maplibregl.NavigationControl(), "top-right");

    stationPopup = new maplibregl.Popup({ offset: 18 })
        .setHTML("<strong>Helsinki (HKI)</strong><br>Passenger Railway Station");

    stationMarker = new maplibregl.Marker({ color: "#00873c" })
        .setLngLat([defaultLon, defaultLat])
        .setPopup(stationPopup)
        .addTo(mapInstance);

    stationMarker.togglePopup();
}

/**
 * Moves the OpenFreeMap camera and marker to the selected station's coordinates.
 * @param {string} stationCode
 */
function updateMapForStation(stationCode) {
    if (!mapInstance || !stationCode) return;

    const coords = stationCoords[stationCode];
    const name = stationMap[stationCode] || stationCode;

    if (coords && typeof coords.lat === "number" && typeof coords.lon === "number") {
        mapInstance.flyTo({
            center: [coords.lon, coords.lat],
            zoom: 13,
            duration: 600
        });

        stationPopup.setHTML(
            `<strong>${name} (${stationCode})</strong><br>Lat: ${coords.lat.toFixed(4)}, Lon: ${coords.lon.toFixed(4)}`
        );
        stationMarker.setLngLat([coords.lon, coords.lat]);

        if (!stationPopup.isOpen()) {
            stationMarker.togglePopup();
        }

        $("#station-coords").text(`${coords.lat.toFixed(4)}° N, ${coords.lon.toFixed(4)}° E`);
    } else {
        $("#station-coords").text("Coordinates unavailable");
    }
}

/**
 * Initializes Chart.js instances for punctuality and train categories.
 */
function initCharts() {
    const punctualityCtx = $("#punctuality-chart")[0].getContext("2d");
    punctualityChart = new Chart(punctualityCtx, {
        type: "doughnut",
        data: {
            labels: ["On Time", "Delayed", "Cancelled"],
            datasets: [
                {
                    data: [0, 0, 0],
                    backgroundColor: ["#00873c", "#dc2626", "#94a3b8"],
                    borderWidth: 2,
                    borderColor: "#ffffff"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { boxWidth: 12, font: { size: 11 } }
                }
            }
        }
    });

    const categoryCtx = $("#category-chart")[0].getContext("2d");
    categoryChart = new Chart(categoryCtx, {
        type: "bar",
        data: {
            labels: ["Commuter", "Long-distance", "Other"],
            datasets: [
                {
                    label: "Trains",
                    data: [0, 0, 0],
                    backgroundColor: ["#3b82f6", "#00873c", "#d97706"],
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0, font: { size: 11 } }
                },
                x: {
                    ticks: { font: { size: 11 } }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

/**
 * Recalculates and updates both Chart.js charts from the currently displayed trains.
 * @param {Array<Object>} trainsList
 */
function updateCharts(trainsList) {
    if (!punctualityChart || !categoryChart) return;

    let onTimeCount = 0;
    let delayedCount = 0;
    let cancelledCount = 0;

    let commuterCount = 0;
    let longDistanceCount = 0;
    let otherCategoryCount = 0;

    trainsList.forEach((train) => {
        if (train.cancelled) {
            cancelledCount++;
        } else if (train.differenceInMinutes > 0) {
            delayedCount++;
        } else {
            onTimeCount++;
        }

        if (train.trainCategory === "Commuter") {
            commuterCount++;
        } else if (train.trainCategory === "Long-distance") {
            longDistanceCount++;
        } else {
            otherCategoryCount++;
        }
    });

    punctualityChart.data.datasets[0].data = [onTimeCount, delayedCount, cancelledCount];
    punctualityChart.update();

    categoryChart.data.datasets[0].data = [commuterCount, longDistanceCount, otherCategoryCount];
    categoryChart.update();
}

/**
 * Fetches passenger stations from Digitraffic using Axios and populates the dropdown.
 */
async function loadStations() {
    updateStatus("Fetching passenger train stations via Axios...");

    try {
        const response = await digitrafficClient.get("/metadata/stations");
        const stations = response.data;

        const passengerStations = stations
            .filter((station) => station.passengerTraffic === true)
            .sort((a, b) => a.stationName.localeCompare(b.stationName, "fi"));

        const $select = $("#station-select");
        $select.empty();
        stationMap = {};
        stationCoords = {};

        passengerStations.forEach((station) => {
            const cleanName = station.stationName.replace(" asema", "");
            stationMap[station.stationShortCode] = cleanName;

            if (typeof station.latitude === "number" && typeof station.longitude === "number") {
                stationCoords[station.stationShortCode] = {
                    lat: station.latitude,
                    lon: station.longitude
                };
            }

            $select.append(
                $("<option>", {
                    value: station.stationShortCode,
                    text: `${cleanName} (${station.stationShortCode})`
                })
            );
        });

        const defaultStation = stationMap["HKI"]
            ? "HKI"
            : passengerStations[0]?.stationShortCode || "";

        if (defaultStation) {
            $select.val(defaultStation);
            updateMapForStation(defaultStation);
            fetchLiveTrains(defaultStation);
        }
    } catch (error) {
        updateStatus(`Error loading stations: ${error.message}`);
        $("#station-select").html('<option value="">Failed to load stations</option>');
    }
}

/**
 * Fetches live trains for a given station short code using Axios.
 * @param {string} stationCode
 */
async function fetchLiveTrains(stationCode) {
    if (!stationCode) return;

    const stationName = stationMap[stationCode] || stationCode;
    updateStatus(`Loading live schedules for ${stationName}...`);

    $("#refresh-btn").prop("disabled", true);
    $("#timetable-body").html(
        '<tr><td colspan="7" class="empty-state">Fetching live train data...</td></tr>'
    );

    try {
        const response = await digitrafficClient.get(`/live-trains/station/${stationCode}`, {
            params: {
                arrived_trains: 0,
                arriving_trains: 5,
                departed_trains: 0,
                departing_trains: 25,
                include_nonstopping: false
            }
        });

        currentTrainsData = response.data;
        processAndRenderTrains();
        updateStatus(
            `Showing live timetable for ${stationName} (${stationCode}) • Updated at ${formatTime(new Date())}`
        );
    } catch (error) {
        updateStatus(`Failed to load trains: ${error.message}`);
        $("#timetable-body").html(
            '<tr><td colspan="7" class="empty-state">Error retrieving data from Digitraffic API.</td></tr>'
        );
    } finally {
        $("#refresh-btn").prop("disabled", false);
    }
}

/**
 * Filters, sorts, and transforms raw train records for rendering.
 */
function processAndRenderTrains() {
    const selectedStation = $("#station-select").val();
    const searchQuery = String($("#custom-search").val() || "").trim().toLowerCase();

    const processedTrains = currentTrainsData
        .map((train) => {
            const stationRow =
                train.timeTableRows.find(
                    (row) => row.stationShortCode === selectedStation && row.type === "DEPARTURE"
                ) || train.timeTableRows.find((row) => row.stationShortCode === selectedStation);

            if (!stationRow) return null;

            const firstRow = train.timeTableRows[0];
            const lastRow = train.timeTableRows[train.timeTableRows.length - 1];
            const originName = stationMap[firstRow.stationShortCode] || firstRow.stationShortCode;
            const destinationName = stationMap[lastRow.stationShortCode] || lastRow.stationShortCode;

            const trainLabel = train.commuterLineID
                ? `Commuter ${train.commuterLineID}`
                : `${train.trainType} ${train.trainNumber}`;

            return {
                trainNumber: train.trainNumber,
                trainType: train.trainType,
                commuterLineID: train.commuterLineID || "",
                trainCategory: train.trainCategory,
                trainLabel,
                origin: originName,
                destination: destinationName,
                scheduledTime: new Date(stationRow.scheduledTime),
                liveEstimateTime: stationRow.liveEstimateTime ? new Date(stationRow.liveEstimateTime) : null,
                differenceInMinutes: stationRow.differenceInMinutes || 0,
                track: stationRow.commercialTrack || "-",
                cancelled: Boolean(train.cancelled || stationRow.cancelled),
                stopType: stationRow.type
            };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a.scheduledTime - b.scheduledTime)
        .filter((item) => {
            if (!searchQuery) return true;
            const searchableText = [
                item.trainLabel,
                item.trainCategory,
                item.origin,
                item.destination,
                item.track
            ]
                .join(" ")
                .toLowerCase();

            return searchableText.includes(searchQuery);
        });

    renderTableRows(processedTrains);
    updateCharts(processedTrains);
}

/**
 * Renders train rows into the timetable using jQuery without flashing.
 * @param {Array<Object>} trainsList
 */
function renderTableRows(trainsList) {
    const $tbody = $("#timetable-body");
    const countLabel = `${trainsList.length} train${trainsList.length === 1 ? "" : "s"}`;
    $("#result-count").text(countLabel);

    if (trainsList.length === 0) {
        $tbody.html(
            '<tr><td colspan="7" class="empty-state">No matching trains found for your current selection or search filter.</td></tr>'
        );
        return;
    }

    const $rows = trainsList.map((train) => {
        const isCommuter = train.trainCategory === "Commuter";
        const categoryClass = isCommuter ? "category-tag category-commuter" : "category-tag category-long";

        const liveEstimateHtml =
            train.liveEstimateTime && train.differenceInMinutes > 0
                ? `<span class="status-delayed">${formatTime(train.liveEstimateTime)}</span>`
                : formatTime(train.scheduledTime);

        let statusHtml = '<span class="status-ontime">On time</span>';
        if (train.cancelled) {
            statusHtml = '<span class="status-cancelled">CANCELLED</span>';
        } else if (train.differenceInMinutes > 0) {
            statusHtml = `<span class="status-delayed">+${train.differenceInMinutes} min late</span>`;
        }

        return $("<tr>")
            .append($("<td>").html(`<span class="train-id">${train.trainLabel}</span>`))
            .append($("<td>").html(`<span class="${categoryClass}">${train.trainCategory}</span>`))
            .append($("<td>").html(`${train.origin} &rarr; <strong>${train.destination}</strong>`))
            .append($("<td>").text(formatTime(train.scheduledTime)))
            .append($("<td>").html(liveEstimateHtml))
            .append($("<td>").html(`<span class="track-box">${train.track}</span>`))
            .append($("<td>").html(statusHtml));
    });

    $tbody.empty().append($rows);
}

/**
 * Formats Date into HH:MM 
 * @param {Date} dateObj
 * @returns {string}
 */
function formatTime(dateObj) {
    if (!(dateObj instanceof Date) || isNaN(dateObj)) return "--:--";
    return dateObj.toLocaleTimeString("fi-FI", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

/**
 * Updates the status bar text via jQuery.
 * @param {string} msg
 */
function updateStatus(msg) {
    $("#status-message").text(msg);
}

/**
 * Attaches jQuery event listeners.
 */
function initEventListeners() {
    $("#station-select").on("change", function () {
        const code = $(this).val();
        updateMapForStation(code);
        fetchLiveTrains(code);
    });

    $("#custom-search").on("input", function () {
        processAndRenderTrains();
    });

    $("#refresh-btn").on("click", function () {
        fetchLiveTrains($("#station-select").val());
    });

    $("#toggle-insights-btn").on("click", function () {
        $("#insights-panel").slideToggle(240, function () {
            if ($(this).is(":visible") && mapInstance) {
                mapInstance.resize();
            }
        });
    });
}

// Boot application once DOM is ready
$(function () {
    initMap();
    initCharts();
    initEventListeners();
    loadStations();
});
