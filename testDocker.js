const { executeWithDocker } = require("./execution/dockerRuntimeClient");

(async () => {
  console.log("🚀 Running Test...");

  const result = await executeWithDocker({
    language: "python",
    code: `
print("Hello Gaurav 🚀")
`,
  });

  console.log("✅ RESULT:");
  console.log(result);
})();