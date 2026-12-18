uniform float uFrom, uTo, uMix, uChrome;
varying vec3 vPoint;

// Move the same stepped write head across the solid and the edge pass.
float writeDistance(){
  float row=floor(vPoint.y*76.);
  float offset=.037*sin(row*32.19)+.019*sin(row*81.3);
  return uMix*1.35-.175-(.5+.46*vPoint.z+.09*vPoint.y+offset);
}
float finishID(float d){
  return d<0. ? uFrom : uTo;
}
