import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const scripts = path.dirname(fileURLToPath(import.meta.url));
const repo = path.dirname(scripts);
const source = path.resolve(process.argv[2] ?? path.join(repo, "../website-dev/mattyjacks7"));
const output = path.join(repo, "games/ecosystemic-evolver");
const requireSource = createRequire(path.join(source, "package.json"));
const nodeModules = path.join(source, "node_modules");
const common = {
  absWorkingDir: source,
  alias: { "@": source, "evolver-source": source },
  bundle: true,
  minify: true,
  target: "es2022",
  jsx: "automatic",
  nodePaths: [nodeModules],
  define: { "process.env.NODE_ENV": '"production"' },
};

const workers = new Map();
const game = await build({
  ...common,
  entryPoints: [path.join(scripts, "ecosystemic-evolver-entry.jsx")],
  outfile: path.join(output, "game.js"),
  metafile: true,
  plugins: [{
    name: "ecosystemic-workers",
    setup(builder) {
      builder.onLoad({ filter: /\.tsx?$/ }, async ({ path: filename }) => {
        let original = await readFile(filename, "utf8");
        // The standalone tester build adds controls to the upstream component.
        if (filename === path.join(source, "components/games/biome-ecology-game.tsx")) {
          const anchor = "  const activeTutorialPerks = useMemo(";
          const healthState = "  const [health, setHealth] = useState(4);";
          const lineEnd = original.indexOf("\n", original.indexOf(anchor));
          if (!original.includes(anchor) || lineEnd < 0 || !original.includes(healthState)) {
            throw new Error("Ecosystem cheat registration point moved");
          }
          const registration = `
  useEffect(() => {
    if (window.frameElement?.id !== "game-frame" ||
        new URLSearchParams(location.search).get("ggTester") !== "1") return;
    window.parent.GGGTestCheats?.register(window, {
      heal: ["Restore animal health", () => { setHealth(4 + activeTutorialPerks.extraHearts); }],
      speed: ["Run the ecosystem at 3× speed", () => { setSimulationSpeed(3); }],
      normal: ["Restore normal simulation speed", () => { setSimulationSpeed(1); }]
    }, () => {
      if (health < 4 + activeTutorialPerks.extraHearts) setHealth(4 + activeTutorialPerks.extraHearts);
    });
  }, [activeTutorialPerks.extraHearts, health]);
`;
          original = original.slice(0, lineEnd + 1) + registration + original.slice(lineEnd + 1);
          original = original.replace(healthState, `  const [health, setHealthValue] = useState(4);
  const setHealth = useCallback((value: number | ((current: number) => number)) => {
    if (window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window)) {
      setHealthValue(current => Math.max(current, typeof value === "function" ? value(current) : value));
    } else {
      setHealthValue(value);
    }
  }, []);`);
        }
        const contents = original.replace(/new URL\("([^"]+\.worker\.ts)", import\.meta\.url\)/g, (_, relative) => {
          const entry = path.resolve(path.dirname(filename), relative);
          const name = path.basename(entry, ".ts") + ".js";
          if (workers.has(name) && workers.get(name) !== entry) throw new Error(`Duplicate worker name: ${name}`);
          workers.set(name, entry);
          return `new URL(${JSON.stringify(name)}, document.baseURI)`;
        });
        return { contents, loader: filename.endsWith(".tsx") ? "tsx" : "ts", resolveDir: path.dirname(filename) };
      });
    },
  }],
});

await Promise.all([...workers].map(([name, entry]) => build({
  ...common,
  entryPoints: [entry],
  outfile: path.join(output, name),
})));

const tailwind = requireSource("tailwindcss");
const postcss = requireSource("postcss");
const inputs = Object.keys(game.metafile.inputs).map((file) => path.resolve(source, file));
const css = await postcss([tailwind({
  content: [path.join(output, "index.html"), ...inputs.filter((file) => !file.startsWith(nodeModules + path.sep))],
  plugins: [requireSource("tailwindcss-animate")],
})]).process("@tailwind base; @tailwind components; @tailwind utilities;", { from: undefined });
await writeFile(path.join(output, "game.css"), css.css);
