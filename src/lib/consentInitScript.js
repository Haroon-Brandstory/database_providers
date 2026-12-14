const { CONSENT_STORAGE_KEY, CONSENT_VERSION } = require("./consent");

function getConsentInitScript() {
  return `(function(){
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag = window.gtag || gtag;
  gtag('consent','default',{
    ad_storage:'denied',
    ad_user_data:'denied',
    ad_personalization:'denied',
    analytics_storage:'denied',
    wait_for_update:500
  });
  try {
    var raw = localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)});
    if (!raw) return;
    var data = JSON.parse(raw);
    if (!data || data.version !== ${JSON.stringify(CONSENT_VERSION)} || !data.categories) return;
    var gpc = navigator.globalPrivacyControl === true;
    var analytics = data.categories.analytics === true;
    var experience = data.categories.experience === true;
    var advertising = data.categories.advertising === true && !gpc;
    gtag('consent','update',{
      ad_storage: advertising ? 'granted' : 'denied',
      ad_user_data: advertising ? 'granted' : 'denied',
      ad_personalization: advertising ? 'granted' : 'denied',
      analytics_storage: analytics ? 'granted' : 'denied'
    });
    window.dataLayer.push({
      event:'dp_consent_update',
      consent_id: data.id || null,
      consent_version: data.version,
      analytics: analytics,
      experience: experience,
      advertising: advertising
    });
    window.clarity = window.clarity || function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};
    window.clarity('consentv2',{
      ad_Storage: advertising ? 'granted' : 'denied',
      analytics_Storage: experience ? 'granted' : 'denied'
    });
  } catch (e) {}
})();`;
}

module.exports = { getConsentInitScript };
