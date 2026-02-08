const { Cluster } = require('puppeteer-cluster');
const { performance } = require('perf_hooks');

(async () => {
  const start = performance.now();

    const cluster = await Cluster.launch({
    concurrency: Cluster.CONCURRENCY_PAGE,
    maxConcurrency: 2,
    monitor: true,         
    timeout: 120_000,       

    puppeteerOptions: {
        executablePath: '/usr/bin/chromium',
        args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        ],
    },
    });

let taskId = 0;

// await cluster.task(async ({ page, data: url }) => {
//   const id = ++taskId;
//   const query = new URL(url).searchParams.get('search');

//   console.log(`[TASK ${id}] START`, query);

//   try {
//     await page.goto(url, {
//       waitUntil: 'domcontentloaded',
//       timeout: 60_000,
//     });

//     const path = `test_${id}_${query.replace(/\s+/g, '_')}.png`;
//     await page.screenshot({ path });

//     console.log(`[TASK ${id}] SAVED`, path);
//   } catch (err) {
//     console.error(`[TASK ${id}] ERROR`, query, err.message);
//     throw err; // IMPORTANT: don’t swallow it
//   }
// });
await cluster.task(async ({ page, data: url }) => {
  const id = ++taskId;
  const playerName = url.split('/').pop().replace('.htm', '');
  await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        );
  console.log(`[TASK ${id}] START`, playerName);

  try {
    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });

    const path = `test_${id}_${playerName}.png`;
    await page.screenshot({ path });

    console.log(`[TASK ${id}] SAVED`, path);
  } catch (err) {
    console.error(`[TASK ${id}] ERROR`, playerName, err.message);
    await page.screenshot({ path: `error_${id}_${playerName}.png` });
    throw err; // IMPORTANT: don’t swallow it
  }
});

//   await cluster.queue(
//     'https://www.pro-football-reference.com/search/search.fcgi?search=Aaron%20Rodgers'
//   );
//   await cluster.queue(
//     'https://www.pro-football-reference.com/search/search.fcgi?search=Patrick%20Mahomes'
//   );
  await cluster.queue(
    "https://www.pro-football-reference.com/players/R/RodgAa00.htm"
  )
  await cluster.queue(
    "https://www.pro-football-reference.com/players/M/MahoPa00.htm"
  )
 

  await cluster.idle();
  await cluster.close();

  const end = performance.now();
  console.log(`Total execution time: ${(end - start).toFixed(2)} ms`);
})();
