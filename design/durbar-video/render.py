import sys,subprocess,os;from playwright.sync_api import sync_playwright
js=open('scene.js').read();FPS=24;N=16*FPS
jobs={'day':(1600,900,0,0,1.2),'night':(1600,900,1,0,1.2),'day-phone':(640,1384,0,1,1.25),'night-phone':(640,1384,1,1,1.25)}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name in sys.argv[1:]:
        W,H,n,p,s=jobs[name];pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=s);pg.set_content('<body style="margin:0;overflow:hidden"></body>');pg.add_script_tag(content=js)
        tmp=f'tmp-{name}.mp4';ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:out_range=tv,format=yuv420p','-c:v','libx264','-crf','27','-preset','medium','-movflags','+faststart',tmp],stdin=subprocess.PIPE)
        for i in range(N):
            pg.evaluate(f'document.body.innerHTML=scene({{W:{W},H:{H},n:{n},p:{p},t:{i/FPS}}});0');im=pg.screenshot(type='jpeg',quality=92);ff.stdin.write(im)
            if i==0: pg.screenshot(path=f'durbar-{name}.jpg',type='jpeg',quality=84)
        ff.stdin.close();assert ff.wait()==0;os.rename(tmp,f'durbar-{name}.mp4');print(name,os.path.getsize(f'durbar-{name}.mp4'))
