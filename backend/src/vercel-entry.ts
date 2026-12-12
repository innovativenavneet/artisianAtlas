import express from "express";

const entryApp = express();
let innerApp: express.Express | null = null;
let bootError: string | null = null;

entryApp.use(async (req, res, next) => {
  if (bootError) {
    res.status(500).json({
      error: {
        code: "SERVER_BOOT_ERROR",
        message: bootError,
      },
    });
    return;
  }

  if (!innerApp) {
    try {
      const mod = (await import("./app.ts")) as { default: express.Express };
      innerApp = mod.default;
    } catch (err) {
      bootError =
        err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ""}` : String(err);
      res.status(500).json({
        error: {
          code: "SERVER_BOOT_ERROR",
          message: bootError,
        },
      });
      return;
    }
  }

  innerApp(req, res, next);
});

export default entryApp;
