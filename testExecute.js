const { executeWithDocker } = require('./execution/dockerRuntimeClient');

async function main() {
  console.log("Testing Java Execution...");
  const javaCode = `
    public class Main {
      public static void main(String[] args) {
        System.out.println("Hello World");
      }
    }
  `;
  const res1 = await executeWithDocker({ language: 'java', code: javaCode });
  console.log(res1);

  console.log("Testing Python Execution...");
  const pyCode = `print("Hello World")`;
  const res2 = await executeWithDocker({ language: 'python', code: pyCode });
  console.log(res2);
  process.exit(0);
}
main();
