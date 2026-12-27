# start-in-source  length-in-film  speed  crop-y
set -e
cd /tmp/claude-0/s/169708173158/scratchpad/footage; rm -rf seg; mkdir seg; i=0
while read ss len sp cy; do i=$((i+1)); n=$(printf %02d $i)
 ffmpeg -y -v error -threads 1 -ss $ss -t $(python3 -c "print($len*$sp+.2)") -i fid.mp4 -an -vf "crop=854:388:0:$cy,hqdn3d=2:2:3:3,setpts=(PTS-STARTPTS)/$sp,fps=24,scale=960:436:flags=lanczos,unsharp=5:5:0.7,eq=contrast=1.07:saturation=1.05,colorbalance=rs=.05:gs=.0:bs=-.05:rh=.05:bh=-.06" -frames:v $(python3 -c "print(round($len*24))") -q:v 3 seg/$n-%03d.jpg &
done <<L
57.1 1.5 1 50
58.75 1.25 1 60
69.2 1.5 1 60
87.0 2.25 1 0
94.2 1.75 1 70
79.2 2 1 60
131.4 2 1 60
136.4 2.25 1 60
141.3 2.25 1 60
169.5 3.5 .95 40
147.8 1.75 1 40
174.1 2 .6 60
143.6 2 1 70
145.6 3 .8 60
L
wait
D=/tmp/claude-0/s/169708173158/scratchpad/film/rec/survey; mkdir -p $D; k=0; for f in seg/*.jpg; do k=$((k+1)); cp $f $D/$(printf %04d $k).jpg; done; echo frames $k
for s in seg/*-001.jpg; do b=${s%-001.jpg}; echo $(basename $b) $(ls $b-*.jpg | wc -l); done | tr '\n' ' '
ls seg/*-0{03,30}.jpg | sort > l; montage -version >/dev/null 2>&1 && montage $(cat l) -tile 6x -geometry 400x+3+3 sheet.jpg || python3 - <<'P'
from PIL import Image
L=open('l').read().split();W=Image.new('RGB',(6*404,-(-len(L)//6)*186))
for i,f in enumerate(L):W.paste(Image.open(f).resize((400,182)),(i%6*404,i//6*186))
W.save('sheet.jpg')
P
echo "export default {survey:{w:960,h:436,fps:24,t0:0,n:$k,events:{},boxes:{}}};" > /tmp/claude-0/s/169708173158/scratchpad/film/rec/index.js
