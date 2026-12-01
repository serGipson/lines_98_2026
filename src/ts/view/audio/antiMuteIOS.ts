export default function antiMuteIOS (src: string) {
    const silentAudio = new Audio(),
        play: any = () => {
            silentAudio.volume = 0;
            silentAudio.loop = true;
            silentAudio.pause();
            return silentAudio.play()
                .catch((e: any) => {
                    console.error(e);
                });
        };
    
    silentAudio.src = src;

    document.addEventListener("visibilitychange", () => {
        if(document.visibilityState === 'visible') {
            play();
        }
    });

    document.addEventListener("touchstart", play, { once: true });
};