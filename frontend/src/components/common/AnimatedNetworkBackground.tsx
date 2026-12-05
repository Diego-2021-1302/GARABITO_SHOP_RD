import React, { useEffect, useRef } from 'react';

interface NetworkNode {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  transitionStart: number;
  transitionDuration: number;
  gridColumn: number;
  gridRow: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

const AnimatedNetworkBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      console.error('Unable to initialize the animated network canvas.');
      return;
    }

    const availableCores = navigator.hardwareConcurrency || 0;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 0;
    const lowResourceDevice =
      (availableCores > 0 && availableCores <= 4) || (deviceMemory > 0 && deviceMemory <= 4);
    const maxCanvasPixels = lowResourceDevice ? 900_000 : 1_500_000;
    const nodes: NetworkNode[] = [];
    const lineBuckets: number[][] = Array.from({ length: 6 }, () => []);
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let connectionDistance = 150;
    let connectionDistanceSquared = connectionDistance * connectionDistance;
    let gridColumns = 1;
    let gridRows = 1;
    let grid: number[][] = [[]];
    let frameId = 0;
    let qualityLevel = 0;
    let previousFrameTime = 0;
    let previousDrawDuration = 0;
    let baselineFrameInterval = 0;
    let slowFrameCount = 0;
    let stableFrameCount = 0;
    let contextLost = false;
    const initialFrameIntervals: number[] = [];

    const setNextTarget = (node: NetworkNode, now: number) => {
      const rangeX = Math.max(24, Math.min(width * 0.24, 150));
      const rangeY = Math.max(24, Math.min(height * 0.24, 150));

      node.fromX = node.x;
      node.fromY = node.y;
      node.toX = clamp(node.x + (Math.random() * 2 - 1) * rangeX, 8, width - 8);
      node.toY = clamp(node.y + (Math.random() * 2 - 1) * rangeY, 8, height - 8);
      node.transitionStart = now;
      node.transitionDuration = 3500 + Math.random() * 5000;
    };

    const createNode = (now: number): NetworkNode => {
      const node: NetworkNode = {
        x: Math.random() * width,
        y: Math.random() * height,
        fromX: 0,
        fromY: 0,
        toX: 0,
        toY: 0,
        transitionStart: now,
        transitionDuration: 0,
        gridColumn: 0,
        gridRow: 0,
      };

      setNextTarget(node, now);
      return node;
    };

    const updateRenderingBudget = () => {
      const devicePixelRatio = window.devicePixelRatio || 1;
      const pixelRatioLimit = width < 600 ? 1.25 : 1.5;
      const areaPixelRatioLimit = Math.sqrt(maxCanvasPixels / (width * height));
      pixelRatio =
        Math.min(devicePixelRatio, pixelRatioLimit, areaPixelRatioLimit)
        * Math.pow(0.85, qualityLevel);

      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const maxNodeCount = lowResourceDevice ? 72 : 112;
      const baseNodeCount = Math.min(
        maxNodeCount,
        Math.max(32, Math.round((width * height) / 10000)),
      );
      const nodeCount = Math.max(20, Math.round(baseNodeCount * Math.pow(0.82, qualityLevel)));

      nodes.length = Math.min(nodes.length, nodeCount);
      while (nodes.length < nodeCount) {
        nodes.push(createNode(performance.now()));
      }
    };

    const resetFrameMetrics = () => {
      previousFrameTime = 0;
      previousDrawDuration = 0;
      baselineFrameInterval = 0;
      slowFrameCount = 0;
      stableFrameCount = 0;
      initialFrameIntervals.length = 0;
    };

    const isPageActive = () => !document.hidden || document.hasFocus();

    const monitorFrameRate = (now: number) => {
      if (previousFrameTime) {
        const interval = now - previousFrameTime;

        if (!baselineFrameInterval) {
          if (interval > 4 && interval < 120) {
            initialFrameIntervals.push(interval);
          }

          if (initialFrameIntervals.length >= 24) {
            const sortedIntervals = [...initialFrameIntervals].sort((a, b) => a - b);
            baselineFrameInterval = sortedIntervals[Math.floor(sortedIntervals.length / 2)];
            initialFrameIntervals.length = 0;
          }
        } else if (
          interval > baselineFrameInterval * 1.6
          || previousDrawDuration > Math.max(4, baselineFrameInterval * 0.25)
        ) {
          slowFrameCount += 1;
          stableFrameCount = 0;

          if (slowFrameCount >= 5 && qualityLevel < 3) {
            qualityLevel += 1;
            slowFrameCount = 0;
            updateRenderingBudget();
          }
        } else {
          slowFrameCount = 0;
          if (interval <= baselineFrameInterval * 1.15) {
            stableFrameCount += 1;

            if (stableFrameCount >= 900 && qualityLevel > 0) {
              qualityLevel -= 1;
              stableFrameCount = 0;
              updateRenderingBudget();
            }
          } else {
            stableFrameCount = 0;
          }
        }
      }

      previousFrameTime = now;
    };

    const draw = (now: number) => {
      if (contextLost) return;

      context.clearRect(0, 0, width, height);

      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        let progress = (now - node.transitionStart) / node.transitionDuration;

        if (progress >= 1) {
          node.x = node.toX;
          node.y = node.toY;
          setNextTarget(node, now);
          progress = 0;
        }

        const easedProgress = progress * progress * (3 - 2 * progress);
        node.x = node.fromX + (node.toX - node.fromX) * easedProgress;
        node.y = node.fromY + (node.toY - node.fromY) * easedProgress;
      }

      for (let index = 0; index < grid.length; index += 1) {
        grid[index].length = 0;
      }
      for (let index = 0; index < lineBuckets.length; index += 1) {
        lineBuckets[index].length = 0;
      }

      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        node.gridColumn = clamp(Math.floor(node.x / connectionDistance), 0, gridColumns - 1);
        node.gridRow = clamp(Math.floor(node.y / connectionDistance), 0, gridRows - 1);
        grid[node.gridRow * gridColumns + node.gridColumn].push(index);
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const first = nodes[i];
        const column = first.gridColumn;
        const row = first.gridRow;
        const firstNeighborColumn = Math.max(0, column - 1);
        const lastNeighborColumn = Math.min(gridColumns - 1, column + 1);
        const firstNeighborRow = Math.max(0, row - 1);
        const lastNeighborRow = Math.min(gridRows - 1, row + 1);

        for (let neighborRow = firstNeighborRow; neighborRow <= lastNeighborRow; neighborRow += 1) {
          for (let neighborColumn = firstNeighborColumn; neighborColumn <= lastNeighborColumn; neighborColumn += 1) {
            const cell = grid[neighborRow * gridColumns + neighborColumn];

            for (let cellIndex = 0; cellIndex < cell.length; cellIndex += 1) {
              const j = cell[cellIndex];
              if (j <= i) continue;

              const second = nodes[j];
              const deltaX = first.x - second.x;
              const deltaY = first.y - second.y;
              const distanceSquared = deltaX * deltaX + deltaY * deltaY;

              if (distanceSquared < connectionDistanceSquared) {
                const opacity = 1 - Math.sqrt(distanceSquared) / connectionDistance;
                const bucketIndex = Math.min(
                  lineBuckets.length - 1,
                  Math.floor(opacity * lineBuckets.length),
                );
                lineBuckets[bucketIndex].push(i, j);
              }
            }
          }
        }
      }

      context.strokeStyle = 'rgb(37, 99, 235)';
      context.lineWidth = 1;

      for (let bucketIndex = 0; bucketIndex < lineBuckets.length; bucketIndex += 1) {
        const bucket = lineBuckets[bucketIndex];
        if (bucket.length === 0) continue;

        context.globalAlpha = 0.58 * Math.sqrt((bucketIndex + 0.5) / lineBuckets.length);
        context.beginPath();
        for (let index = 0; index < bucket.length; index += 2) {
          const first = nodes[bucket[index]];
          const second = nodes[bucket[index + 1]];
          context.moveTo(first.x, first.y);
          context.lineTo(second.x, second.y);
        }
        context.stroke();
      }

      const pulse = (Math.sin(now / 900) + 1) / 2;
      context.fillStyle = 'rgb(24, 201, 244)';
      context.globalAlpha = 0.13 + pulse * 0.07;
      context.beginPath();
      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        const radius = 3.2 + pulse * 0.6;
        context.moveTo(node.x + radius, node.y);
        context.arc(node.x, node.y, radius, 0, Math.PI * 2);
      }
      context.fill();

      context.globalAlpha = 0.75 + pulse * 0.15;
      context.beginPath();
      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        context.moveTo(node.x + 1.8, node.y);
        context.arc(node.x, node.y, 1.8, 0, Math.PI * 2);
      }
      context.fill();
      context.globalAlpha = 1;
    };

    const animate = (now: number) => {
      frameId = 0;
      if (contextLost) return;

      monitorFrameRate(now);
      const drawStart = performance.now();
      draw(now);
      previousDrawDuration = performance.now() - drawStart;

      if (isPageActive()) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const scheduleFrame = () => {
      if (contextLost) return;

      if (!isPageActive()) {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
        draw(performance.now());
        return;
      }

      if (!frameId) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const resize = () => {
      const previousWidth = width;
      const previousHeight = height;
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);

      if (previousWidth && previousHeight) {
        nodes.forEach((node) => {
          node.x *= width / previousWidth;
          node.fromX *= width / previousWidth;
          node.toX *= width / previousWidth;
          node.y *= height / previousHeight;
          node.fromY *= height / previousHeight;
          node.toY *= height / previousHeight;
        });
      }

      connectionDistance = Math.min(180, Math.max(125, Math.min(width, height) * 0.45));
      connectionDistanceSquared = connectionDistance * connectionDistance;
      gridColumns = Math.max(1, Math.ceil(width / connectionDistance));
      gridRows = Math.max(1, Math.ceil(height / connectionDistance));
      grid = Array.from({ length: gridColumns * gridRows }, () => []);
      updateRenderingBudget();
      resetFrameMetrics();

      scheduleFrame();
    };

    const handleVisibilityChange = () => {
      if (isPageActive()) resetFrameMetrics();
      scheduleFrame();
    };
    const handlePageResume = () => {
      if (!isPageActive()) return;
      resetFrameMetrics();
      scheduleFrame();
    };
    const handlePageHide = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };
    const handleContextRestored = () => {
      contextLost = false;
      qualityLevel = 3;
      updateRenderingBudget();
      resetFrameMetrics();
      scheduleFrame();
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handlePageResume);
    window.addEventListener('pageshow', handlePageResume);
    window.addEventListener('pagehide', handlePageHide);
    canvas.addEventListener('contextlost', handleContextLost);
    canvas.addEventListener('contextrestored', handleContextRestored);
    resize();

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handlePageResume);
      window.removeEventListener('pageshow', handlePageResume);
      window.removeEventListener('pagehide', handlePageHide);
      canvas.removeEventListener('contextlost', handleContextLost);
      canvas.removeEventListener('contextrestored', handleContextRestored);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <div aria-hidden="true" className="animated-network-background">
      <canvas ref={canvasRef} />
    </div>
  );
};

export default AnimatedNetworkBackground;
