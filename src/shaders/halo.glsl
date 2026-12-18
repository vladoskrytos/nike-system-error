varying vec2 vUV;
uniform float uForm;
uniform vec2 uScale;
void main(){
 vec2 p=(vUV-.5)*uScale;
 float angle=atan(p.y,p.x);
 float r=length(p);
 float a=angle+uForm*1.9;
 float ripple=.009*sin(7.*a)+.004*sin(19.*a)+.002*sin(43.*a);
 float d=r-1.+ripple;
 float sweep=abs(atan(p.x,p.y))/3.141593;
 float strength=smoothstep(sweep,sweep+.13,uForm*1.14);
 if(strength==0. || r>2.65){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float core=exp(-abs(d)*168.);
 float strands=0.;
 if(abs(d)<.15)for(int i=1;i<=5;i++){
   float k=float(i);
   float thread=d+.017*k*sin(a*3.+k*1.7+.61*sin(8.*a))+.012*sin(16.*a+k);
   strands+=exp(-abs(thread)*270.)*(.25+.22*sin(k+a*5.));
 }
 float power=.77+.23*sin(5.*angle+.7*sin(13.*angle));
 float glow=(.76*exp(-abs(d)*17.)+.36*exp(-abs(d)*4.))*power;
 vec3 rgb=vec3(1.,.026,.007)*(glow+strands*1.65)+vec3(1.7,.45,.28)*core;
 gl_FragColor=vec4(rgb*strength,1.);
}
