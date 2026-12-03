const WU=["Calentamiento","200 libre suave + 4×50 (25 técnica/25 nado) c/60s",400],
CD=["Vuelta a la calma","100 suave",100],
WL=["Calentamiento","300 suave + 4×50 progresivos c/60s + 4×25 rápidos c/45s",600];
const P=(d,m)=>["Principal",d,m],C=(d,m)=>["Complementario",d,m],T=(d,m)=>["Técnico",d,m],X=(d,m)=>["Test",d,m];
const W=[
[["USRPT libre · test",[WU,X("15 m y 25 m libre; 15 m y 25 m mariposa; 50 libre y 50 mariposa desde salida; 3 min entre cada uno",180),P("8×25 libre @13.25 c/45s · 100 suave · 8×25 @13.25 c/45s",500),CD]],
 ["Lactato · tolerancia",[WU,P("Tolerancia: 3×(3×50 libre a ritmo de 100, ≈26.5, descanso 30s) · 4 min entre series",450),C("Producción: 4×25 mariposa a tope, descanso 90s",100),CD]],
 ["Resistida + salidas",[WU,P("6×15 m resistido (goma/arrastre) c/2 min",90),P("6×15 m libre desde salida c/2 min",90),P("4×25 mariposa desde salida c/2:30",100),T("4×50 con 10 m subacuático c/60s",200),CD]]],
[["USRPT mariposa",[WU,T("4×25 salida + 10 m subacuático c/50s",100),P("8×25 mariposa @14.50 c/45s · 100 suave · 8×25 @14.50 c/45s",500),CD]],
 ["Lactato · tolerancia",[WU,P("Tolerancia: 3×(3×50 libre a ritmo de 100, descanso 25s) · 4 min entre series",450),C("4×50 mariposa a ritmo (≈29), descanso 40s",200),CD]],
 ["Resistida + salidas",[WU,P("8×15 m resistido c/2 min",120),P("6×15 m libre desde salida c/2 min",90),P("6×25 mariposa desde salida c/2:30",150),T("4×50 patada c/60s",200),CD]]],
[["USRPT libre",[WU,P("10×25 @13.25 c/45s · 100 suave · 10×25 @13.25 c/45s",600),C("4×50 patada c/60s",200),CD]],
 ["Lactato · bajo fatiga",[WU,P("3×75 a ritmo de 100 (libre, mariposa, libre), descanso 8 min",225),P("4×25 mariposa a tope, descanso 2 min",100),C("2×100 pull suave, descanso 30s",200),CD]],
 ["Resistida + salidas",[WU,P("6×25 resistido c/2:30",150),P("6×25 libre desde salida c/2:30",150),P("4×25 mariposa desde salida c/3 min",100),T("4×50 con subacuático c/60s",200),CD]]]
];

const W_MORE=[
[["USRPT mariposa · descarga",[WU,P("8×25 @14.50 c/50s · 100 suave · 6×25 @14.50 c/50s",450),CD]],
 ["Lactato · descarga",[WU,P("Tolerancia: 2×(3×50 libre a ritmo de 100, descanso 30s) · 4 min entre series",300),CD]],
 ["Test 15/25 m · descarga",[WU,X("15 m y 25 m libre y mariposa, 3 min entre cada uno",80),P("4×15 m resistido c/2 min",60),P("6×15 m libre desde salida c/2 min",90),CD]]],
[["USRPT libre",[WU,T("4×25 salida + subacuático c/50s",100),P("12×25 @13.15 c/40s · 100 suave · 8×25 @13.15 c/40s",600),CD]],
 ["Lactato · ritmo 100",[WU,P("3×100 libre a ritmo objetivo (≈53.0), descanso 15 min",300),C("4×50 mariposa técnica suave, descanso 30s",200),CD]],
 ["Asistida + libre",[WU,P("4×15 m resistido c/2 min",60),P("4×15 m asistido c/2 min",60),P("6×25 libre desde salida c/2:30",150),P("4×25 mariposa c/3 min",100),C("4×50 patada mariposa c/60s",200),CD]]],
[["USRPT mariposa",[WU,P("12×25 @14.40 c/40s · 100 suave · 8×25 @14.40 c/40s",600),CD]],
 ["Lactato · 2.º 50",[WU,P("2×75 a ritmo de carrera (libre, mariposa), descanso 8 min · luego 1×100 libre a ritmo de carrera tras 15 min",250),C("Producción: 4×25 sprint, descanso 2 min",100),C("4×50 pull suave, descanso 20s",200),CD]],
 ["Asistida + libre",[WU,P("4×15 m resistido c/2 min",60),P("6×15 m asistido c/2 min",90),P("6×25 libre desde salida c/2:30",150),P("4×25 mariposa c/3 min",100),C("4×50 patada c/60s",200),CD]]],
[["USRPT libre",[WU,P("16×25 @13.10 c/35s · 100 suave · 6×25 @13.10 c/35s",650),CD]],
 ["Lactato · mariposa",[WU,P("2×100 mariposa a ritmo objetivo (≈58.0), descanso 15 min",200),P("4×50 libre rápido, descanso 2 min",200),CD]],
 ["Asistida + libre",[WU,P("6×15 m asistido c/2 min",90),P("8×25 libre desde salida c/2:30",200),P("6×25 mariposa desde salida c/3 min",150),CD]]],
[["USRPT mariposa · descarga",[WU,P("8×25 @14.40 c/45s · 100 suave · 8×25 @14.40 c/45s",500),CD]],
 ["Test 100 libre",[WL,X("100 libre desde salida con parcial de 50 y de 25, a tope",100),C("100 suave",100),CD]],
 ["Test 100 mariposa",[WL,X("100 mariposa desde salida con parcial de 50 y de 25, a tope",100),C("100 suave",100),CD]]],
[["USRPT específico libre",[WU,T("4×25 salida desde el poyete c/60s",100),P("4×50 al ritmo del 100 libre (≈26.5) c/1:15 · 100 suave · 8×25 @13.00 c/35s",500),CD]],
 ["Lactato · 100+50",[WU,P("2×100 a ritmo de carrera (1 libre, 1 mariposa), descanso 15 min",200),C("4×50 pull suave, descanso 20s",200),T("4×25 salida + viraje, descanso 60s",100),CD]],
 ["Salidas, virajes, llegadas",[WU,T("6×25 salida + subacuático hasta 15 m c/2 min",150),T("4×25 viraje (5 m entrada, 5 m salida) c/1:30",100),T("4×25 llegada con 3 brazadas rápidas c/1:30",100),P("4×25 sprint libre/mariposa c/2 min",100),CD]]],
[["USRPT específico mariposa",[WU,P("3×50 mariposa al ritmo del 100 (≈29) c/1:30 · 100 suave · 6×25 @14.30 c/35s",400),P("6×25 libre @13.10 c/40s",150),CD]],
 ["Lactato · carrera",[WU,P("2×100 a ritmo de carrera con salida y viraje reales (libre, mariposa), descanso 15–20 min",200),P("4×50 rápido, descanso 2 min",200),CD]],
 ["Salidas, virajes, llegadas",[WU,P("8×25 salida + subacuático c/2 min",200),T("4×25 viraje c/1:30",100),T("4×25 llegada c/1:30",100),P("4×25 sprint c/2 min",100),CD]]],
[["Puesta a punto",[WU,P("6×25 libre @13.00 c/45s · 100 suave · 6×25 mariposa @14.30 c/45s",400),CD]],
 ["Puesta a punto",[WU,P("1×100 a ritmo de carrera, descanso 15 min, luego 2×50 rápidos, descanso 3 min",200),T("4×25 salida, descanso 60s",100),CD]],
 ["Salidas y sprint",[WU,P("6×25 salida + subacuático c/2 min",150),P("4×25 sprint c/2:30",100),CD]]],
[["Activación",[WU,P("4×25 libre + 4×25 mariposa a ritmo c/60s",200),CD]],
 ["Activación",[WU,P("4×25 desde salida, descanso 90s · 2×50 a ritmo, descanso 3 min",200),CD]],
 ["Test final / competición",[WL,X("100 libre y 100 mariposa a tope, con parciales (en días distintos, o ≥1 h entre ambos)",200),CD]]]
];
W.push(...W_MORE);
const PH=["Fuerza específica","Fuerza específica","Fuerza específica","Descarga","Potencia","Potencia","Potencia","Descarga + test","Especificidad","Especificidad","Puesta a punto","Puesta a punto · final"];
const WHY=[
["Ritmo de carrera con calidad y economía de nado. Familiariza al cuerpo con el ritmo del 100.","Tolerancia al ritmo del 100 con recuperaciones que permiten repetir. Es un estímulo más metabólico.","Fuerza aplicada con técnica limpia; luego se convierte en potencia. La carga debe ralentizar poco y no cambiar la mecánica."],
["Más repeticiones y menos descanso: sostener el ritmo objetivo.","Sostener la velocidad en el 2.º 50 y a ritmo de 100.","Velocidad máxima: asistida moderada (supervisada), sin romper la técnica."],
["Ritmos de carrera y mantenimiento de la velocidad en los dos largos.","Tolerancia al esfuerzo intenso con salida y viraje reales.","Salidas, subacuático, virajes y llegadas, y calidad neuromuscular."]
];
const REG=["Tiempo de cada repetición, media y diferencia primera/última, esfuerzo (1–10), calidad técnica (1–5) y descanso real.","Tiempo de cada repetición, caída entre la 1.ª y la última, esfuerzo y técnica en los últimos metros.","Tiempo de cada 15 m (la mejor y la media), técnica y descanso. Para cuando una repetición pierda velocidad."];
