console.log('Start');

import fs from 'fs';
import path from 'path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const MAIN_FOLDER = path.join(__dirname, '');
const ORIGINS_FOLDER = path.join(MAIN_FOLDER, 'origins');
const RESULTS_FOLDER = path.join(MAIN_FOLDER, 'results');

const LEVELS_MAX_COUNT = 50;

clearDirectory(RESULTS_FOLDER);
createDirectory(RESULTS_FOLDER);

const origins = fs.readdirSync(ORIGINS_FOLDER);
console.log('Origins:', origins.length);

origins.forEach(origin => {
    const content = fs.readFileSync(path.join(ORIGINS_FOLDER, origin), 'utf8'),
        levels = JSON.parse(content),
        directory = path.join(RESULTS_FOLDER, origin.replace('.json', '')),
        levelsCount = levels.length,
        step = LEVELS_MAX_COUNT,
        filesCount = Math.ceil(levelsCount / step),
        config = {
            count: levelsCount,
            step: step
        };

    console.log({
        origin,
        levelsCount,
        step,
        filesCount
    });

    createDirectory(directory);

    for(let i = 0; i < filesCount; i++) {
        const start = i * step;
        const end = start + step;
        const levelsChunk = levels.slice(start, end);
        const levelsChankFormatted = levelsChunk.map((level) => {
            return level.combinations.reduce((acc, combination) => {
                acc[combination.result] = combination.content;
                return acc;
            }, {});
        }, {});

        //minify levelsChankFormatted

        fs.writeFileSync(path.join(directory, `levels_${i + 1}.json`), JSON.stringify(levelsChankFormatted));
    }

    fs.writeFileSync(path.join(directory, 'config.json'), JSON.stringify(config, null, 2));
});

console.log('Done');

function clearDirectory(directory) {
    if(fs.existsSync(directory)) {
        fs.rmdirSync(directory, { recursive: true });
    }
};

function createDirectory(directory) {
    if(!fs.existsSync(directory)) {
        fs.mkdirSync(directory);
    }
};