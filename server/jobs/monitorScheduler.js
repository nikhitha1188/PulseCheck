const cron = require("node-cron");
const Monitor = require("../models/Monitor");
const { performCheck } = require("../services/monitorCheckService");

const MAX_CONCURRENCY = 10;
let running = false;

const runChecks = async () => {
  if (running) return;
  running = true;
  try {
    const monitors = await Monitor.find({ state: "active" }).select("_id url").lean();
    let nextIndex = 0;
    const workers = Array.from(
      { length: Math.min(MAX_CONCURRENCY, monitors.length) },
      async () => {
        while (nextIndex < monitors.length) {
          const monitor = monitors[nextIndex++];
          try {
            await performCheck(monitor);
          } catch (error) {
            console.error(`Monitor check could not be stored for ${monitor._id}: ${error.message}`);
          }
        }
      },
    );
    await Promise.all(workers);
  } catch (error) {
    console.error(`Scheduled monitor batch failed: ${error.message}`);
  } finally {
    running = false;
  }
};

const startMonitorScheduler = () => cron.schedule("* * * * *", runChecks);

module.exports = { runChecks, startMonitorScheduler };
