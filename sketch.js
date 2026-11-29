let timeLabels = [];
let seriesData = {};
let selectedSeries = ['conf0', 'conf1', 'conf2', 'conf3', 'conf4', 'conf5', 'conf6', 'conf7', 'conf8', 'conf9'];
let legendLabels = ['Jazz Street', 'LA HipHop', 'Waack', 'Krump', 'House', 'Lock', 'Jazz Ballet', 'Pop', 'Break', 'MiddleHiphop'];
let colors = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf"];
let video;
let xMax;
let currentIndex = 0;

function initializeCanvas() {
  const container = document.getElementById('sketch-container');
  let canvas = createCanvas(container.clientWidth, container.clientHeight);
  canvas.parent('sketch-container');
  background(255);
  video = document.getElementById('videoPlayer');

  loadData();
  drawAxes();
  plotData();
  drawLegend();

  canvasInitialized = true;
}

function windowResized() {
  if (!canvasInitialized) return;
  const container = document.getElementById('sketch-container');
  resizeCanvas(container.clientWidth, container.clientHeight);
  background(255);
  drawAxes();
  plotData();
  drawLegend();
}

function loadData() {
  if (!window.dataFromCSV || window.dataFromCSV.length === 0) {
    console.error('CSVデータが読み込まれていません。');
    return; // データがない場合はここで処理を終了
  }
  // 最大値と最小値を見つけるための変数を初期化
  let yMin = Infinity;
  let yMax = -Infinity;

  xMax = window.dataFromCSV.length - 1;
  timeLabels = [];

  // timeLabelsの読み込み
  for (let r = 0; r < window.dataFromCSV.length; r++) {
    timeLabels.push(window.dataFromCSV[r][0]);
  }

  // seriesDataの読み込み
  for (let i = 0; i < selectedSeries.length; i++) {
    seriesData[selectedSeries[i]] = [];
    for (let r = 0; r < window.dataFromCSV.length; r++) {
      const rawValue = window.dataFromCSV[r][i + 6];
      const parsedValue = parseFloat(rawValue) || 0; // 数値に変換
      seriesData[selectedSeries[i]].push(parsedValue);
      // 最大値と最小値を更新
      if (parsedValue < yMin) {
        yMin = parsedValue;
      }
      if (parsedValue > yMax) {
        yMax = parsedValue;
      }
    }
  }
  // 計算した最大値と最小値を返す
  return { maxValue: yMax, minValue: yMin };
}

function drawAxes() {
  stroke(0);
  strokeWeight(1);

  line(50, height - 50, width - 200, height - 50);
  line(50, height - 50, 50, 50);

  for (let y = 0; y <= 1; y += 0.2) {
    let yPos = map(y, 0, 1, height - 50, 50);
    line(45, yPos, 55, yPos);
    textAlign(RIGHT, CENTER);
    text(y.toFixed(1), 40, yPos);
  }

  for (let x = 0; x <= xMax; x += 10) {
    let xPos = map(x, 0, xMax, 50, width - 200);
    line(xPos, height - 45, xPos, height - 55);
    textAlign(CENTER, TOP);
    text(x, xPos, height - 40);
  }
}

function plotData() {
  if (!selectedSeries || Object.keys(seriesData).length === 0) {
    return; // エラーになる前にここで処理を終了させる
  }
  console.log("selectedSeries:", selectedSeries);
  console.log("seriesData:", seriesData);
  for (let i = 0; i < selectedSeries.length; i++) {
    stroke(colors[i]);
    strokeWeight(2);
    noFill();
    beginShape();
    if (seriesData[selectedSeries[i]]) {
      for (let j = 0; j < seriesData[selectedSeries[i]].length; j++) {
        let x = map(j, 0, xMax, 50, width - 200);
        let y = map(seriesData[selectedSeries[i]][j], 0, 1, height - 50, 50);
        vertex(x, y);
      }
    }
    endShape();
  }
}

function drawLegend(maxIndex = -1, secondIndex = -1) {
  if (!selectedSeries || Object.keys(seriesData).length === 0) {
    return; // データがまだないときは何もしない
  }
  textAlign(LEFT, CENTER);
  textSize(13);

  for (let i = 0; i < legendLabels.length; i++) {
    let y = 60 + i * 30;
    stroke(colors[i]);
    strokeWeight(2);
    line(width - 180, y, width - 160, y);

    noStroke();
    fill(0);
    textAlign(LEFT, CENTER);
    text(legendLabels[i], width - 150, y);

    textAlign(RIGHT, CENTER);
    text(seriesData[selectedSeries[i]][currentIndex].toFixed(2), width - 20, y);

    if (i === maxIndex) {
      noFill();
      stroke('black');
      strokeWeight(2);
      rect(width - 185, y - 13, 170, 26, 5);
    }

    if (i === secondIndex) {
      noFill();
      stroke('black');
      strokeWeight(2);
      drawingContext.setLineDash([5, 5]);
      rect(width - 185, y - 13, 170, 26, 5);
      drawingContext.setLineDash([]);
    }
  }

  fill(0);
  noStroke();
  textAlign(LEFT, CENTER);
  textSize(14);
  text(`Current Index: ${currentIndex}`, width - 180, 60 + legendLabels.length * 30 + 30);
}

function mousePressed() {
  if (!canvasInitialized || !video || !(video.duration > 0)) return;
  if (mouseX > 50 && mouseX < width - 200 && mouseY > 50 && mouseY < height - 50) {
    const clickedIndex = round(map(mouseX, 50, width - 200, 0, xMax));
    const newTime = ((clickedIndex + 0.01) / (xMax + 1)) * video.duration;
    video.currentTime = newTime;
    video.play();
  }
}

function draw() {
  if (canvasInitialized && video && video.readyState >= 2) {
    const currentTime = video.currentTime;
    const duration = video.duration;

    if (duration > 0) {
      // 散布図側（tsne.js）と同じ式で、いま再生中のクリック番号を求める
      currentIndex = constrain(floor((currentTime / duration) * (xMax + 1)), 0, xMax);

      background(255);
      drawAxes();
      plotData();

      let maxVal = -1, secondVal = -1;
      let maxIndex = -1, secondIndex = -1;
      for (let i = 0; i < selectedSeries.length; i++) {
        let val = seriesData[selectedSeries[i]][currentIndex];
        if (val > maxVal) {
          secondVal = maxVal;
          secondIndex = maxIndex;
          maxVal = val;
          maxIndex = i;
        } else if (val > secondVal) {
          secondVal = val;
          secondIndex = i;
        }
      }

      drawLegend(maxIndex, secondIndex);

      const markerX = map(currentIndex, 0, xMax, 50, width - 200);
      stroke('black');
      strokeWeight(2);
      line(markerX, height - 50, markerX, 50);

      if (mouseX > 50 && mouseX < width - 200 && mouseY > 50 && mouseY < height - 50) {
        drawingContext.setLineDash([5, 5]);
        stroke('gray');
        line(mouseX, height - 50, mouseX, 50);
        drawingContext.setLineDash([]);
      }
    }
  }
}