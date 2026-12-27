# Shukriya, the film

Built with the hackathon-video skill's engine (three.js, exact frames). 1:54, 1280x720, 24 fps.

- `film.json` is the script, `shots/` the four acts, `kit/` the town, bus, people and props.
- `cut_survey.sh` cuts the muted street interviews from the team's earlier video. The clips are not stored here, because they show members of the public.
- The interviews were about health insurance, for an earlier project. The film says so on screen. Keep that label.
- Rs 214 a month and the app screen are our own concept. The film says so on screen.

`npm install`, `npm run voice`, `npm run sound`, then `SOFT=1 node tools/parts.mjs out/film.mp4 4`.
