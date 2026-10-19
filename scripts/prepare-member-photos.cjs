const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const sourceDir = path.resolve(__dirname, "../../portrait-generation/outputs");
const destinationDir = path.resolve(__dirname, "../public/membros");

if (!sourceDir.startsWith(path.resolve(__dirname, "../.."))) {
  throw new Error("A pasta de origem está fora do projeto esperado.");
}

fs.mkdirSync(destinationDir, { recursive: true });

async function main() {
  const files = fs.readdirSync(sourceDir).filter((file) => /^[MW]\d{2}-.+\.png$/i.test(file));
  await Promise.all(files.map(async (file) => {
    const id = file.slice(0, 3).toLowerCase();
    await sharp(path.join(sourceDir, file))
      .resize(640, 800, { fit: "cover", position: "attention" })
      .webp({ quality: 84, effort: 5 })
      .toFile(path.join(destinationDir, `${id}.webp`));
  }));
  console.log(`${files.length} fotos preparadas em ${destinationDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
