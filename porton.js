/* La portada: la acuarela de la invitación se pinta en directo y su portón se abre.
   Todo ocurre en un solo lienzo WebGL. Las medidas (x, y) están en píxeles de la acuarela original (1485 × 1059).
   Porton(lienzo, 'm' | 'd') devuelve una promesa con { pinta, camara, abre, dibuja, talla }. */
(function () {
  var REGION = { m: [213, 1253, -420, 1189], d: [-240, 1725, -160, 1189] };
  var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAG = [
    '#version 300 es', 'precision highp float;',
    'uniform sampler2D uI,uT,uL,uA;',
    'uniform vec4 uR;',            // región de la acuarela que cubren las texturas: x0, x1, y0, y1
    'uniform vec2 uV;',            // tamaño del lienzo en píxeles
    'uniform vec3 uC;',            // cámara: x, y del centro y píxeles de pantalla por píxel de acuarela
    'uniform vec2 uTile;',         // tamaño de cada casilla del mapa de tiempos
    'uniform float uT0,uFin,uG,uLod;',
    'out vec4 o;',
    'const vec3 P=vec3(252.,249.,244.)/255.;',
    'float ss(float a,float b,float x){return smoothstep(a,b,x);}',
    'vec3 den(vec3 c){return -log(max(c,vec3(.012))/P);}',
    'float mapa(vec2 uv,float i,float j){vec2 h=.75/uTile;return .4+16.4*texture(uT,(vec2(i,j)+clamp(uv,h,1.-h))/vec2(3.,2.)).r;}',
    // cuánto de este punto queda dentro del arco del portón (0 fuera, 1 dentro)
    'float dist(vec2 p){if(p.y<562.){float w=p.x<730.5?217.:216.;vec2 q=(p-vec2(730.5,562.))/vec2(w,160.5);float l=length(q);return (1.-l)*mix(w,160.5,abs(q.y)/max(l,.0001));}',
    ' float k=(p.y-562.)/311.;return min(min(p.x-(513.5-6.*k),(946.5+10.*k)-p.x),872.-p.y);}',
    'vec3 cuadro(vec2 p){',
    ' vec2 uv=vec2((p.x-uR.x)/(uR.y-uR.x),(p.y-uR.z)/(uR.w-uR.z));',
    ' if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)return P;',
    ' vec3 fin=texture(uI,uv).rgb;if(uFin>=1.)return fin;',
    ' vec3 D=den(fin),Dl=den(textureLod(uI,uv,uLod).rgb);',
    ' vec2 ua=vec2(clamp(uv.x,.004,.996)*.5,uv.y);',
    ' vec3 A=-log(max(texture(uA,ua).rgb,.012)),U=-log(max(texture(uA,ua+vec2(.5,0.)).rgb,.012));',
    ' float ta=uT0-mapa(uv,0.,0.),tb=uT0-mapa(uv,1.,0.),tc=uT0-mapa(uv,2.,0.),tu=uT0-mapa(uv,0.,1.),tp=uT0-mapa(uv,1.,1.);',
    ' float ka=ss(0.,.16,ta),ku=ss(0.,.16,tu),kb=ss(0.,.26,tb),kc=ss(0.,.5,tc);',
    ' vec3 B=max(Dl-A,0.),C=D-A-B;',
    ' float lap=texture(uL,uv).r*1.34*ss(0.,.12,tp)*(1.-kc)*(1.-.3*max(ka,ku))*(1.-.25*kb);',
    ' vec3 d=A*ka*(1.+.42*exp(-max(ta,0.)/.4))+U*ku*(1.-ka)*(1.+.42*exp(-max(tu,0.)/.4))+B*kb*(1.+.3*exp(-max(tb,0.)/.34))+C*kc+lap*vec3(1.,1.03,1.09);',
    ' return mix(P*exp(-d),fin,uFin);}',
    // una hoja del portón que gira sobre su bisagra hacia dentro
    'vec4 hoja(vec2 p,float lado,float g){',
    ' const float d=1050.,cx=731.,cy=640.,x0=-222.5;float x=lado<0.?p.x-cx:cx-p.x;',
    ' float s=sin(g),c=cos(g),q=x*s-d*c;if(q>-1.)return vec4(0.);float u=d*(x0-x)/q;float w=lado<0.?225.5:219.5;if(u<0.||u>w)return vec4(0.);',
    ' vec2 h=vec2(lado<0.?cx+x0+u:cx-x0-u,cy+(p.y-cy)*(d+u*s)/d);float aa=max(1.2,1.3/uC.z);float k=clamp(dist(h)/aa+.5,0.,1.)*clamp((w-u)/aa+.5,0.,1.);',
    ' vec3 t=cuadro(h);t*=mix(1.,.62-.2*u/w,s);return vec4(t,1.)*k;}',
    'void main(){',
    ' vec2 f=vec2(gl_FragCoord.x,uV.y-gl_FragCoord.y);vec2 p=uC.xy+(f-uV*.5)/uC.z;',
    ' vec4 muro=vec4(cuadro(p),1.);',
    ' if(uG>.0005){float aa=1./uC.z;float e=dist(p),dentro=clamp(e/aa+.5,0.,1.);if(dentro>0.){',
    '  vec4 h=hoja(p,-1.,uG);h+=hoja(p,1.,uG)*(1.-h.a);',
    // sombra del grosor del muro sobre lo que se ve al otro lado
    '  float som=(.62*exp(-e/10.)+.30*exp(-e/46.))*min(uG*2.2,1.);h+=vec4(vec3(.16,.10,.08)*som,som)*(1.-h.a);',
    '  muro=mix(muro,h,dentro);}}',
    ' o=muro;}'
  ].join('\n');

  function imagen(src) {
    return new Promise(function (ok, mal) {
      var i = new Image(); i.decoding = 'async';
      i.onload = function () { ok(i); }; i.onerror = mal; i.src = src;
    });
  }

  window.Porton = function (lienzo, cual, ruta) {
    var gl = lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return Promise.reject(new Error('sin WebGL2'));
    ruta = ruta || 'img/';
    return Promise.all(['porton', 'tiempos', 'lapiz', 'aguada'].map(function (n) { return imagen(ruta + n + '-' + cual + '.webp'); })).then(function (I) {
      function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      ['uI', 'uT', 'uL', 'uA'].forEach(function (n, k) {
        var gris = k === 1 || k === 2;
        gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gris ? gl.R8 : gl.RGB8, gris ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, I[k]);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (k === 0) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(gl.getUniformLocation(pr, n), k);
      });
      var u = {}; ['uR', 'uV', 'uC', 'uTile', 'uT0', 'uFin', 'uG', 'uLod'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
      gl.uniform4fv(u.uR, REGION[cual]); gl.uniform2f(u.uTile, I[1].naturalWidth / 3, I[1].naturalHeight / 2); gl.uniform1f(u.uLod, 2.2);
      var e = { t: 0, fin: 0, g: 0, x: 733, y: 560, s: 1, w: 1, h: 1, d: 1 };
      var P = {
        estado: e,
        talla: function (w, h, d) { e.w = Math.round(w * d); e.h = Math.round(h * d); e.d = d; if (lienzo.width !== e.w || lienzo.height !== e.h) { lienzo.width = e.w; lienzo.height = e.h; } return P; },
        pinta: function (t) { e.t = t; e.fin = Math.max(0, Math.min(1, (t - 15.6) / 1.2)); return P; },   // de 0,4 (papel) a 16,8 (terminada)
        camara: function (x, y, s) { e.x = x; e.y = y; e.s = s; return P; },
        abre: function (g) { e.g = g; return P; },
        dibuja: function () {
          gl.viewport(0, 0, e.w, e.h); gl.uniform2f(u.uV, e.w, e.h); gl.uniform3f(u.uC, e.x, e.y, e.s * e.d);
          gl.uniform1f(u.uT0, e.t); gl.uniform1f(u.uFin, e.fin); gl.uniform1f(u.uG, e.g);
          gl.drawArrays(gl.TRIANGLES, 0, 3); return P;
        }
      };
      return P;
    });
  };
})();
