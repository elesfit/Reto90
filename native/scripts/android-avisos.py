"""Avisos con la app cerrada y cuadro de la racha para la pantalla de inicio del teléfono.

Agrega al proyecto Android generado: los dibujos, el diseño del cuadro, los permisos y las piezas del manifiesto.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
main = root / "android/app/src/main"
res = main / "res"
if not res.is_dir():
    raise SystemExit("No existe el proyecto Android generado")


def escribir(ruta, texto):
    destino = res / ruta
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text('<?xml version="1.0" encoding="utf-8"?>\n' + texto, encoding="utf-8")


# La llama blanca que Android muestra arriba, al lado de la hora.
escribir("drawable/aviso_llama.xml", """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:pathData="M12.6,2C13.2,5.4 17.9,8 17.9,13.9C17.9,18 15.2,21.5 12,21.5C8.8,21.5 6.1,18.3 6.1,14.6C6.1,11.6 7.7,9.9 8.7,8.2C9.2,9.4 9.9,10 10.7,10.2C10.2,7.2 10.9,4 12.6,2Z"/>
</vector>
""")
escribir("drawable/widget_fondo.xml", """<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="135" android:startColor="#FF121212" android:endColor="#FF4D0F16"/>
    <corners android:radius="22dp"/>
</shape>
""")
escribir("layout/widget_racha.xml", """<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/widget_todo"
    android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="horizontal"
    android:gravity="center_vertical" android:paddingStart="10dp" android:paddingEnd="14dp" android:background="@drawable/widget_fondo">
    <ImageView android:id="@+id/widget_rafi" android:layout_width="64dp" android:layout_height="70dp" android:scaleType="fitCenter" android:importantForAccessibility="no"/>
    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="10dp" android:orientation="vertical">
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:baselineAligned="true">
            <TextView android:id="@+id/widget_n" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FFFFFFFF" android:textSize="30sp" android:textStyle="bold" android:includeFontPadding="false"/>
            <TextView android:id="@+id/widget_u" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="6dp" android:textColor="#FFE6E6E6" android:textSize="13sp" android:maxLines="1"/>
        </LinearLayout>
        <TextView android:id="@+id/widget_t" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:textColor="#FFD0D0D0" android:textSize="13sp" android:maxLines="2" android:ellipsize="end"/>
    </LinearLayout>
</LinearLayout>
""")
escribir("xml/widget_racha_info.xml", """<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android" android:minWidth="180dp" android:minHeight="70dp"
    android:minResizeWidth="150dp" android:minResizeHeight="60dp" android:targetCellWidth="3" android:targetCellHeight="1"
    android:updatePeriodMillis="3600000" android:initialLayout="@layout/widget_racha" android:previewLayout="@layout/widget_racha"
    android:previewImage="@drawable/widget_dia_7" android:resizeMode="horizontal|vertical" android:widgetCategory="home_screen"
    android:description="@string/widget_racha_texto"/>
""")
escribir("values/avisos.xml", """<resources>
    <string name="widget_racha_nombre">Mi racha</string>
    <string name="widget_racha_texto">Tu racha del reto y lo que toca hoy.</string>
</resources>
""")
for archivo in sorted((root.parent / "mapa/ui/rafaga/fijas").glob("chico-dia-*.webp")):
    destino = res / "drawable-nodpi" / ("widget_" + archivo.stem.removeprefix("chico-").replace("-", "_") + ".png")
    destino.parent.mkdir(parents=True, exist_ok=True)
    Image.open(archivo).convert("RGBA").save(destino, optimize=True)

manifest = main / "AndroidManifest.xml"
texto = manifest.read_text(encoding="utf-8")
# ACCESS_NETWORK_STATE: sin él, Android cierra la app al programar la consulta del canal.
for permiso in ("RECEIVE_BOOT_COMPLETED", "ACCESS_NETWORK_STATE"):
    if "android.permission." + permiso not in texto:
        texto = texto.replace("<application", f'<uses-permission android:name="android.permission.{permiso}" />\n    <application', 1)
if "com.elesfit.reto90.avisos.AvisosReceiver" not in texto:
    texto = texto.replace("</application>", """    <receiver android:name="com.elesfit.reto90.avisos.AvisosReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
        <service android:name="com.elesfit.reto90.avisos.CanalJob" android:exported="false" android:permission="android.permission.BIND_JOB_SERVICE" />
        <receiver android:name="com.elesfit.reto90.avisos.RachaWidget" android:exported="false" android:label="@string/widget_racha_nombre">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_racha_info" />
        </receiver>
    </application>""", 1)
manifest.write_text(texto, encoding="utf-8")
# Los recursos se buscan por nombre: sin esto, el achicador de Android podría borrarlos.
escribir("raw/avisos_keep.xml", '<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@drawable/aviso_llama,@drawable/widget_*,@layout/widget_racha"/>\n')
print("Avisos y cuadro de la racha agregados")
