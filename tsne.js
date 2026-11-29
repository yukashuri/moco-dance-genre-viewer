// 散布図（t-SNE / UMAP / PCA）と、再生位置に合わせた遷移の軌跡を描く
let tsneP5Instance = null;
let tsneDataGlobal = [];
let currentHighlightedVideo = '';

// 軌跡に表示する点の数（スライダーで変更）
let forwardCount = 5;   // 未来（点線）
let backwardCount = 5;  // 過去（実線）

function bindSlider(sliderId, labelId, setValue) {
    const slider = document.getElementById(sliderId);
    const label = document.getElementById(labelId);
    if (!slider || !label) return;
    slider.addEventListener('input', () => {
        setValue(Number(slider.value));
        label.textContent = slider.value;
    });
}
bindSlider('forwardCountSlider', 'forwardCountLabel', v => { forwardCount = v; });
bindSlider('backwardCountSlider', 'backwardCountLabel', v => { backwardCount = v; });

// 「Load Video」から選ばれた動画を強調表示する
window.addEventListener('highlightVideo', (event) => {
    currentHighlightedVideo = event.detail.videoName;
});

// クリップ名（例: gJS_sFM_cAll_d03_mJS0_ch01_12）を動画名とクリップ番号に分ける
function splitClipLabel(label) {
    const m = label.match(/^(.+)_([0-9]+)$/);
    return m ? { video: m[1], clip: Number(m[2]) } : { video: label, clip: 0 };
}

function loadTSNECSV(url) {
    return fetch(url)
        .then(res => res.text())
        .then(data => {
            const rows = data.trim().split("\n").slice(1);
            const seen = new Set();
            const points = [];
            rows.forEach(row => {
                const cols = row.trim().split(",");
                const label = cols[3];
                // split1 と split2 の両方に入っている動画は、同じクリップが2回（別の座標で）入っている。
                // グラフ側（search.js）と合わせて、最初に出てくる方（split1）だけを使う
                if (seen.has(label)) return;
                seen.add(label);
                const { video, clip } = splitClipLabel(label);
                points.push({
                    x: parseFloat(cols[0]),
                    y: parseFloat(cols[1]),
                    genre: cols[2],
                    label,
                    video,
                    clip
                });
            });
            return points;
        });
}

function setupTSNEPlot(data) {
    tsneDataGlobal = data;

    const genreColors = {
        "Jazz Street": "#1f77b4", "LA HipHop": "#ff7f0e", Waack: "#2ca02c",
        Krump: "#d62728", House: "#9467bd", Lock: "#8c564b",
        "Jazz Ballet": "#e377c2", Pop: "#7f7f7f", Break: "#bcbd22",
        MiddleHiphop: "#17becf"
    };

    const genreMapping = {
        gJS: "Jazz Street", gLH: "LA HipHop", gWA: "Waack", gKR: "Krump",
        gHO: "House", gLO: "Lock", gJB: "Jazz Ballet", gPO: "Pop",
        gBR: "Break", gMH: "MiddleHiphop"
    };

    // 散布図の種類を切り替えたときは、前の描画を消してから作り直す
    if (tsneP5Instance) {
        tsneP5Instance.remove();
    }

    tsneP5Instance = new p5((p) => {
        let xMin, xMax, yMin, yMax, plotWidth, plotHeight;
        const margin = { left: 40, right: 140, top: 20, bottom: 20 };

        const toScreen = (d) => ({
            x: p.map(d.x, xMin, xMax, margin.left, margin.left + plotWidth),
            y: p.map(d.y, yMin, yMax, margin.top + plotHeight, margin.top)
        });

        p.setup = () => {
            const container = document.getElementById("tsne-container");
            const canvas = p.createCanvas(container.clientWidth, container.clientHeight);
            canvas.parent("tsne-container");
            p.frameRate(10);

            const xVals = tsneDataGlobal.map(d => d.x);
            const yVals = tsneDataGlobal.map(d => d.y);
            xMin = Math.min(...xVals);
            xMax = Math.max(...xVals);
            yMin = Math.min(...yVals);
            yMax = Math.max(...yVals);

            plotWidth = p.width - margin.left - margin.right;
            plotHeight = p.height - margin.top - margin.bottom;
        };

        p.draw = () => {
            p.background(255);

            const videoElement = document.getElementById('videoPlayer');
            const currentTime = videoElement ? videoElement.currentTime : 0;
            const duration = videoElement && videoElement.duration > 0 ? videoElement.duration : 1;

            const normalPoints = [];
            const highlightedPoints = [];

            tsneDataGlobal.forEach(d => {
                const { x, y } = toScreen(d);
                const genreName = genreMapping[d.genre] || d.genre;
                const point = { x, y, size: 6, color: genreColors[genreName] || "#ccc", label: d.label, clip: d.clip };
                if (currentHighlightedVideo && d.video === currentHighlightedVideo) {
                    point.size = 10;
                    highlightedPoints.push(point);
                } else {
                    normalPoints.push(point);
                }
            });

            p.noStroke();
            normalPoints.forEach(pt => {
                p.fill(pt.color);
                p.circle(pt.x, pt.y, pt.size);
            });

            highlightedPoints.forEach(pt => {
                p.fill(pt.color);
                p.stroke('black');
                p.strokeWeight(2);
                p.circle(pt.x, pt.y, pt.size);
            });

            // 選ばれた動画のクリップを時間順に並べ、再生位置に当たるクリップを求める
            const clips = highlightedPoints.slice().sort((a, b) => a.clip - b.clip);
            const totalClips = clips.length;
            let currentIndex = Math.floor((currentTime / duration) * totalClips);
            currentIndex = Math.max(0, Math.min(currentIndex, totalClips - 1));
            const currentPlayPoint = clips[currentIndex];

            if (currentPlayPoint) {
                const pastStartIdx = Math.max(0, currentIndex - backwardCount);
                const futureEndIdx = Math.min(totalClips - 1, currentIndex + forwardCount);

                // 過去の軌跡（実線）
                p.noFill();
                p.stroke(currentPlayPoint.color);
                p.strokeWeight(3);
                p.beginShape();
                for (let i = pastStartIdx; i <= currentIndex; i++) {
                    p.vertex(clips[i].x, clips[i].y);
                }
                p.endShape();

                // 未来の軌跡（点線）
                p.drawingContext.setLineDash([5, 5]);
                p.beginShape();
                for (let i = currentIndex; i <= futureEndIdx; i++) {
                    p.vertex(clips[i].x, clips[i].y);
                }
                p.endShape();
                p.drawingContext.setLineDash([]);

                // 現在の再生位置
                p.fill(currentPlayPoint.color);
                p.stroke('red');
                p.strokeWeight(4);
                p.circle(currentPlayPoint.x, currentPlayPoint.y, currentPlayPoint.size + 10);
            }

            // マウスに一番近い点を大きく表示
            let closestPoint = null;
            let minDist = Infinity;
            normalPoints.concat(highlightedPoints).forEach(pt => {
                const d = p.dist(p.mouseX, p.mouseY, pt.x, pt.y);
                if (d < minDist) {
                    minDist = d;
                    closestPoint = pt;
                }
            });
            if (closestPoint && minDist < 50) {
                p.noStroke();
                p.fill(closestPoint.color);
                p.circle(closestPoint.x, closestPoint.y, closestPoint.size + 18);
            }

            // 凡例
            const legendX = p.width - 130;
            let legendY = 30;
            p.textAlign(p.LEFT, p.CENTER);
            p.textSize(12);
            for (const [genre, color] of Object.entries(genreColors)) {
                p.fill(color);
                p.noStroke();
                p.circle(legendX, legendY, 10);
                p.fill(0);
                p.text(genre, legendX + 10, legendY);
                legendY += 20;
            }

            p.fill(0);
            p.noStroke();
            p.textSize(14);
            p.textAlign(p.RIGHT, p.BOTTOM);
            p.text(`Current Index: ${currentPlayPoint ? currentIndex : '-'}`, p.width - 80, p.height - 20);
        };

        // 点をクリックすると、その動画のそのクリップの位置から再生する
        p.mousePressed = (event) => {
            if (event && event.target && p.canvas && event.target !== p.canvas) return;
            if (p.mouseX < 0 || p.mouseY < 0 || p.mouseX > p.width || p.mouseY > p.height) return;

            let clicked = null;
            let minDist = Infinity;
            tsneDataGlobal.forEach(d => {
                const { x, y } = toScreen(d);
                const distance = p.dist(p.mouseX, p.mouseY, x, y);
                if (distance < minDist) {
                    minDist = distance;
                    clicked = d;
                }
            });
            if (!clicked || minDist > 50) return;

            const videoBaseLabel = clicked.video;
            const totalClips = tsneDataGlobal.filter(pt => pt.video === videoBaseLabel).length;
            const videoPath = `video/${videoBaseLabel.replace("_cAll_", "_c01_")}.mp4`;

            currentHighlightedVideo = videoBaseLabel;
            window.loadAndPlayVideo(videoPath, (clicked.clip - 1 + 0.01) / totalClips);
            window.dispatchEvent(new CustomEvent('videoDataReload', { detail: { videoName: videoBaseLabel } }));

            // 上のドロップダウンも、クリックした動画に合わせる
            const genreDropdown = document.getElementById('videoPart1');
            const detailDropdown = document.getElementById('videoPart4');
            const parts = videoBaseLabel.split("_");
            genreDropdown.value = parts[0];
            genreDropdown.dispatchEvent(new Event('change'));
            detailDropdown.value = parts.slice(3).join("_");
        };

        p.windowResized = () => {
            const container = document.getElementById("tsne-container");
            p.resizeCanvas(container.clientWidth, container.clientHeight);
            plotWidth = p.width - margin.left - margin.right;
            plotHeight = p.height - margin.top - margin.bottom;
        };
    });
}
