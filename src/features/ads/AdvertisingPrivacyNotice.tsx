import { reopenAdPrivacyChoices } from './googleConsent';

export function AdvertisingPrivacyNotice({ locale }: { locale: string }) {
  if (locale === 'ar') return (
    <section lang="ar" dir="rtl" className="space-y-3 text-sm leading-relaxed text-white/70">
      <h2 className="text-lg font-semibold text-white">خيارات الإعلانات وملفات تعريف الارتباط</h2>
      <p>آخر تحديث لإشعار الإعلانات في 9 نوفمبر 2026.</p>
      <p>تدير شركة Quizball LLC موقع quizball.io. عند تفعيل الإعلانات، نستخدم Google AdSense لعرضها. قد تستخدم Google وشركاؤها الإعلانيون ملفات تعريف الارتباط وإشارات الويب وعناوين IP ومعلومات الجهاز وبيانات التفاعل مع الإعلانات لعرضها وتخصيصها وقياس أدائها ومنع الاحتيال.</p>
      <p>تتيح رسالة الموافقة من Google لزوّار المنطقة الاقتصادية الأوروبية والمملكة المتحدة وسويسرا الموافقة أو الرفض أو إدارة أغراض الإعلانات والشركاء. وتستند Google إلى هذه الخيارات لتحديد الإعلانات التي يمكن عرضها. عند تفعيل الإعلانات، يمكنك مراجعة خياراتك من خلال إعدادات الخصوصية وملفات تعريف الارتباط.</p>
      <p>
        اطّلع على <a href="https://policies.google.com/technologies/partner-sites?hl=ar" className="underline">كيفية استخدام Google للمعلومات الواردة من المواقع التي تستخدم خدماتها</a> وأدِر تخصيص الإعلانات في <a href="https://myadcenter.google.com/?hl=ar" className="underline">مركز إدارة الإعلانات من Google</a>. للاستفسار عن استخدام Quizball للبيانات، راسلنا على <a href="mailto:nika@quizball.io" dir="ltr" className="underline">nika@quizball.io</a>.
      </p>
      {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && (
        <button type="button" onClick={reopenAdPrivacyChoices} className="underline underline-offset-4">إعدادات الخصوصية وملفات تعريف الارتباط</button>
      )}
    </section>
  );
  if (locale === 'id') return (
    <section lang="id" className="space-y-3 text-sm leading-relaxed text-white/70">
      <h2 className="text-lg font-semibold text-white">Pilihan iklan dan cookie</h2>
      <p>Pemberitahuan iklan diperbarui pada 9 November 2026.</p>
      <p>Quizball LLC mengelola quizball.io. Saat iklan diaktifkan, kami menggunakan Google AdSense untuk menampilkan iklan. Google dan mitra periklanannya dapat menggunakan cookie, suar web, alamat IP, informasi perangkat, dan data interaksi dengan iklan untuk menayangkan, mempersonalisasi, dan mengukur iklan serta mencegah penipuan.</p>
      <p>Untuk pengunjung di Wilayah Ekonomi Eropa, Inggris Raya, atau Swiss, pesan persetujuan Google menyediakan opsi untuk menyetujui, menolak, atau mengelola tujuan periklanan dan mitra. Google menggunakan pilihan ini untuk menentukan iklan yang dapat ditampilkan. Saat iklan diaktifkan, kamu dapat meninjau kembali pilihanmu di pengaturan privasi dan cookie.</p>
      <p>
        Baca <a href="https://policies.google.com/technologies/partner-sites?hl=id" className="underline">cara Google menggunakan informasi dari situs yang memakai layanannya</a> dan kelola personalisasi di <a href="https://myadcenter.google.com/?hl=id" className="underline">Pusat Iklan Saya Google</a>. Jika ada pertanyaan tentang penggunaan data oleh Quizball, kirim email ke <a href="mailto:nika@quizball.io" className="underline">nika@quizball.io</a>.
      </p>
      {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && (
        <button type="button" onClick={reopenAdPrivacyChoices} className="underline underline-offset-4">Pengaturan privasi dan cookie</button>
      )}
    </section>
  );
  if (locale === 'it') return (
    <section lang="it" className="space-y-3 text-sm leading-relaxed text-white/70">
      <h2 className="text-lg font-semibold text-white">Pubblicità e preferenze sui cookie</h2>
      <p>Informativa sulla pubblicità aggiornata il 9 novembre 2026.</p>
      <p>Quizball LLC gestisce quizball.io. Quando la pubblicità è attiva, utilizziamo Google AdSense per mostrare annunci. Google e i suoi partner pubblicitari possono utilizzare cookie, web beacon, indirizzi IP, informazioni sul dispositivo e dati sulle interazioni con gli annunci per pubblicare, personalizzare e misurare la pubblicità e prevenire le frodi.</p>
      <p>Se ti trovi nello Spazio economico europeo, nel Regno Unito o in Svizzera, il messaggio di Google ti permette di dare o negare il consenso oppure di gestire le finalità pubblicitarie e i partner. Google usa le tue scelte per stabilire quali annunci mostrare. Quando la pubblicità è attiva, puoi rivedere le tue scelte nelle impostazioni della privacy e dei cookie.</p>
      <p>
        Scopri <a href="https://policies.google.com/technologies/partner-sites?hl=it" className="underline">come Google utilizza le informazioni dei siti che usano i suoi servizi</a> e gestisci la personalizzazione nel <a href="https://myadcenter.google.com/?hl=it" className="underline">Centro per gli annunci di Google</a>. Per domande su come Quizball utilizza i dati, scrivi a <a href="mailto:nika@quizball.io" className="underline">nika@quizball.io</a>.
      </p>
      {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && (
        <button type="button" onClick={reopenAdPrivacyChoices} className="underline underline-offset-4">Impostazioni della privacy e dei cookie</button>
      )}
    </section>
  );
  return (
    <section lang="en" className="space-y-3 text-sm leading-relaxed text-white/70">
      <h2 className="text-lg font-semibold text-white">Advertising and cookie choices</h2>
      <p>Advertising notice updated November 9, 2026.</p>
      <p>Quizball LLC operates quizball.io. When advertising is enabled, we use Google AdSense to display ads. Google and its advertising partners may use cookies, web beacons, IP addresses, device information and ad interactions to deliver, personalize and measure advertising and prevent fraud.</p>
      <p>For visitors in the European Economic Area, the United Kingdom and Switzerland, Google’s consent message provides choices to consent, decline or manage advertising purposes and partners. Google uses these choices to determine which ads can be served. You can reopen your choices through Privacy and cookie settings when advertising is enabled.</p>
      <p>
        Read <a href="https://policies.google.com/technologies/partner-sites" className="underline">how Google uses information from sites that use its services</a> and manage personalization in <a href="https://myadcenter.google.com/" className="underline">Google My Ad Center</a>. For questions about Quizball’s use of data, email <a href="mailto:nika@quizball.io" className="underline">nika@quizball.io</a>.
      </p>
      {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && (
        <button type="button" onClick={reopenAdPrivacyChoices} className="underline underline-offset-4">Privacy and cookie settings</button>
      )}
    </section>
  );
}
