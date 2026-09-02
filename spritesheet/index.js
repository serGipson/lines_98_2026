import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import spritesmith from "spritesmith";
import crypto from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log("Started spritesheet");

const dirs = readdirSync(__dirname + "/images/"),
    resDir = __dirname + "/.." + "/src/assets/images/spritesheets";

console.log("list", dirs);

fs.mkdir(resDir, () => {
    deletAllFiles(resDir)
        .then(() => {
            generFiles();
        });
});

const generFiles = () => {
    dirs.forEach((dirName) => {
        console.log("dirName", dirName);
        const images = readdirSync(__dirname + "/images/" + dirName);
        console.log(images);
        spritesmith.run(
            {
                algorithm: "binary-tree",
                padding: 4,
                src: images.map((imgName) => __dirname + "/images/" + dirName + "/" + imgName)
            }, (err, result) => {

            if(err) {
                console.error(err);
                return;
            }

            const hash = crypto.createHash("shake128", {outputLength: 16}).update(result.image).digest("hex");
    
            fs.writeFileSync(resDir + "/" + dirName + "_" + hash + ".png", result.image);
            fs.writeFileSync(resDir + "/" + dirName + ".json", generAtlas(result.coordinates, result.properties, dirName + "_" + hash + ".png"));
        });
    });
};

function generAtlas(coordinates, properties, imgName) {
    coordinates = copyObject(coordinates);
    properties = copyObject(properties);

    return JSON.stringify({
        frames: Object.keys(coordinates).reduce((iter, key) => {
            const data = coordinates[key];
            iter[cutKey(key)] = {
                "frame": {
                    "x": data.x,
                    "y": data.y,
                    "w": data.width,
                    "h": data.height
                },
                "rotated": false,
                "trimmed": true
            };
            return iter;
        }, {}),
        meta: {
            "app": "gipi_packer",
            "version": "0.1",
            "image": imgName,
            "format": "RGBA8888",
            "size": {
              "w": properties.width || 1,
              "h": properties.height || 1
            },
            "scale": 1
          }
    });
}

function cutKey(key) {
    const fileName = key.split("/").pop().split(".");
    fileName.pop();
    return fileName.join(".");
}

function readdirSync(src) {
    const blacklist = [".DS_Store"];
    return fs.readdirSync(src).filter((key) => !blacklist.includes(key));
}

function copyObject(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function deletAllFiles(dirUrl) {
    return readDir(dirUrl)
        .then(files => Promise.all(files.map(file => unlink(dirUrl + "/" + file))));
}

function readDir(dirUrl) {
    return new Promise((resolve, reject) => {
        fs.readdir(dirUrl, (err, files) => {
            if(!err) {
                resolve(files);
            } else {
                reject(err);
            }
        });
    });
}

function unlink(url) {
    return new Promise((resolve) => {
        fs.unlink(url, resolve);
    });
}
