import { Filter } from "pixi.js-legacy";

export class SaturationFilter extends Filter {
    constructor(saturation: number = 0.5) {
        const fragmentShader = `
            precision mediump float;
            varying vec2 vTextureCoord;
            uniform sampler2D uSampler;
            uniform float saturation;
            
            void main(void) {
                vec4 color = texture2D(uSampler, vTextureCoord);
                float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
                color.rgb = mix(vec3(gray), color.rgb, saturation);
                gl_FragColor = color;
            }
        `;
        
        super(undefined, fragmentShader, {
            saturation: saturation
        });

        this.setResolution(window.devicePixelRatio || 1);
        this.setAutoFit(false);
    }
    
    public set(value: number): void {
        this.uniforms.saturation = value;
    }

    public get(): number {
        return this.uniforms.saturation;
    }

    public setResolution(resolution: number): void {
        this.resolution = resolution;
    }

    public setAutoFit(autoFit: boolean): void {
        this.autoFit = autoFit;
    }
}