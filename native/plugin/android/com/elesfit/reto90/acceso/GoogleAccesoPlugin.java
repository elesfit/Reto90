package com.elesfit.reto90.acceso;

import android.os.CancellationSignal;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/** Abre el selector de cuentas de Google del celular. Devuelve el comprobante; no lo guarda ni lo registra. */
@CapacitorPlugin(name = "GoogleAcceso")
public class GoogleAccesoPlugin extends Plugin {
  @PluginMethod
  public void entrar(PluginCall call) {
    String clientId = call.getString("clientId", "");
    if (clientId == null || !clientId.endsWith(".apps.googleusercontent.com")) {
      call.reject("Falta la configuración de Google", "CONFIGURACION");
      return;
    }
    GetCredentialRequest pedido = new GetCredentialRequest.Builder()
        .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build())
        .build();
    CredentialManager.create(getContext()).getCredentialAsync(
        getActivity(), pedido, new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
        new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
          @Override
          public void onResult(GetCredentialResponse respuesta) {
            Credential credencial = respuesta.getCredential();
            if (!(credencial instanceof CustomCredential)
                || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credencial.getType())) {
              call.reject("Respuesta inesperada de Google", "RESPUESTA");
              return;
            }
            try {
              JSObject salida = new JSObject();
              salida.put("idToken", GoogleIdTokenCredential.createFrom(credencial.getData()).getIdToken());
              call.resolve(salida);
            } catch (RuntimeException error) {
              call.reject("Respuesta inesperada de Google", "RESPUESTA");
            }
          }

          @Override
          public void onError(GetCredentialException error) {
            if (error instanceof GetCredentialCancellationException) call.reject("Cancelado", "CANCELADO");
            else if (error instanceof NoCredentialException) call.reject("Sin cuenta de Google", "SIN_CUENTA");
            else call.reject("Google no respondió", "GOOGLE");
          }
        });
  }
}
