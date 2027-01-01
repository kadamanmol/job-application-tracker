"use strict";

function drawSignIn({available,loading,message,locked=false}){
 const notice=message?'<p class="signin-message" role="alert">'+e(message)+'</p>':'';
 const actions=loading?'<p role="status">Checking your session…</p>':
  '<div class="signin-actions">'+(locked?btn('logout','Retry sign-out','primary'):
  (available?btn('login','Continue with Google','primary'):'')+
  (message?btn('authRetry','Try again'):'')+
  btn('demo','Explore sample workspace',available?'':'primary'))+'</div>';
 const guidance=locked?'Your workspace is hidden on this device.':
  available?'Sign in to save your applications and resume versions. Google sign-in does not connect Gmail.':
  'Cloud sign-in is unavailable. You can explore Applylog with fictional applications and resumes.';
 $('main').innerHTML='<section class="signin" aria-labelledby="signin-title">'+
  '<div class="signin-brand"><div class="signin-mark">'+mark+'<strong>Applylog</strong></div>'+
  '<p>Track applications, responses and deadlines in one place.</p></div>'+
  '<div class="signin-content"><h1 id="signin-title">Your job search workspace</h1>'+
  (loading?'':'<p>'+guidance+'</p>')+notice+actions+
  (loading||locked?'':'<small>Sample changes reset on refresh.</small>')+'</div></section>';
}
