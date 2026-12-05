(() => {
  const canvases = Array.from(document.querySelectorAll("canvas.stress-chart"));
  if (!canvases.length) return;

  const dataCache = new Map();
  const seriesColors = Array.from({ length: 8 }, (_, index) =>
    `--chart-series-${index + 1}`
  );
  const chartTitles = {
    CPU_Performance: "CPU performance",
    CPU_Cores_Clock: "CPU core clock",
    Battery_Level: "Battery level",
    Battery_Temperature: "Battery temperature",
    Battery_Voltage: "Battery voltage",
  };
  const plot = { left: 74, right: 920, top: 52, bottom: 300 };

  function getThemeColor(styles, property, fallback) {
    return styles.getPropertyValue(property).trim() || fallback;
  }

  function getChartData(url) {
    if (!dataCache.has(url)) {
      dataCache.set(
        url,
        fetch(url).then((response) => {
          if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
          }
          return response.json();
        })
      );
    }
    return dataCache.get(url);
  }

  function draw(canvas, chart, styles) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width) return;

    const pixelRatio = window.devicePixelRatio || 1;
    const cssHeight = bounds.width * 360 / 960;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(cssHeight * pixelRatio);

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context is unavailable");
    }

    const scale = canvas.width / 960;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, 960, 360);
    context.fillStyle = getThemeColor(styles, "--chart-background", "#ffffff");
    context.fillRect(0, 0, 960, 360);

    const gridColor = getThemeColor(styles, "--chart-grid", "#cbd5e1");
    const axisColor = getThemeColor(styles, "--chart-axis", "#64748b");
    const textColor = getThemeColor(styles, "--chart-text", "#334155");
    const title = chartTitles[canvas.dataset.chart] || canvas.dataset.chart;

    context.font = "18px Roboto, sans-serif";
    context.fillStyle = textColor;
    context.textAlign = "left";
    context.fillText(`${title} - estimated from screenshot`, plot.left, 30);

    context.strokeStyle = gridColor;
    context.lineWidth = 1;
    for (let index = 0; index <= 4; index += 1) {
      const y = plot.top + index * (plot.bottom - plot.top) / 4;
      context.beginPath();
      context.moveTo(plot.left, y);
      context.lineTo(plot.right, y);
      context.stroke();
    }

    context.strokeStyle = axisColor;
    context.beginPath();
    context.moveTo(plot.left, plot.top);
    context.lineTo(plot.left, plot.bottom);
    context.lineTo(plot.right, plot.bottom);
    context.stroke();

    context.font = "12px Roboto, sans-serif";
    context.fillStyle = textColor;
    context.textAlign = "left";
    context.fillText("Test start", plot.left, 326);
    context.textAlign = "right";
    context.fillText("Test end (relative)", plot.right, 326);
    context.save();
    context.translate(22, 190);
    context.rotate(-Math.PI / 2);
    context.textAlign = "center";
    context.fillText("Source chart scale (relative)", 0, 0);
    context.restore();

    chart.forEach((series, index) => {
      const coreNumber = Number(series.name.match(/^Core (\d+)$/)?.[1]);
      const colorIndex = Number.isInteger(coreNumber) ? coreNumber : 0;
      context.strokeStyle = getThemeColor(
        styles,
        seriesColors[colorIndex],
        "#2563eb"
      );
      context.lineWidth = 2;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.beginPath();
      series.points.forEach(([x, y], pointIndex) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (pointIndex === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();

      context.fillStyle = context.strokeStyle;
      context.textAlign = "left";
      context.fillText(series.name, plot.left + 8 + index * 100, 348);
    });
  }

  async function renderCanvas(canvas) {
    const dataUrl = new URL(canvas.dataset.chartData, document.baseURI).href;
    try {
      const data = await getChartData(dataUrl);
      const chart = data[canvas.dataset.chart];
      if (!Array.isArray(chart) || !chart.length) {
        throw new Error(`No chart data found for ${canvas.dataset.chart}`);
      }
      draw(canvas, chart, getComputedStyle(document.body));
    } catch (error) {
      console.error(`Error rendering stress-test chart ${canvas.dataset.chart}:`, error);
      canvas.setAttribute("aria-label", "Stress-test chart unavailable");
    }
  }

  function renderAll() {
    canvases.forEach((canvas) => renderCanvas(canvas));
  }

  const observer = new MutationObserver(renderAll);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  let resizeScheduled = false;
  window.addEventListener("resize", () => {
    if (resizeScheduled) return;
    resizeScheduled = true;
    window.requestAnimationFrame(() => {
      resizeScheduled = false;
      renderAll();
    });
  });

  renderAll();
})();
