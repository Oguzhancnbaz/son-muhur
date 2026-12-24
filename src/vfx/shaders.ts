import { defaultFilterVert, GlProgram, Filter } from "pixi.js";
const fragment = (main: string) => `
precision highp float;
in vec2 vTextureCoord;
uniform sampler2D uTexture;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform float uStep;
void main(){
 vec4 src=texture(uTexture,vTextureCoord);
 ${main}
}`;
export function shader(wipe: boolean) {
  return new Filter({
    glProgram: GlProgram.from({
      vertex: defaultFilterVert,
      fragment: fragment(
        wipe
          ? `
 vec2 size=uOutputFrame.zw;
 vec2 pos=vTextureCoord*uInputSize.xy-size*.5;
 float radius=uStep*(length(size)*.5+36.)-18.;
 float d=length(pos)-radius;
 float rim=exp(-abs(d)/5.)*0.23;
 finalColor=(src+vec4(vec3(1.,.85,.63)*rim,0.))*(1.-smoothstep(-15.,15.,d));
 `
          : "finalColor=vec4(mix(src.rgb,vec3(src.a),uStep),src.a);",
      ),
    }),
    resources: { fx: { uStep: { value: 0, type: "f32" } } },
  });
}
