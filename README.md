# वंशावळ

कोणताही परिवार आपली वंशावळ बनवू शकतो: नावे जोडणे, बदलणे, कोण कोणाचे काय लागते ते पाहणे, आणि चूक झाली तर बदल परत करणे. मोबाइलसाठी बनवलेले. कोणतेही build लागत नाही.

## GitHub Pages वर सुरू करणे

Settings → Pages → Source: **Deploy from a branch** → Branch: **main**, folder **/ (root)** → Save.

## सगळ्यांसाठी शेअरिंग सुरू करणे (Google Sheet)

`config.js` रिकामे असेपर्यंत वंशावळ फक्त वापरणाऱ्याच्या फोनमध्ये जतन होते. सगळ्यांनी एकच वंशावळ बदलण्यासाठी:

1. नवीन Google Sheet बनवा. **ती कोणाशीही शेअर करू नका.**
2. **Extensions → Apps Script** उघडा आणि `google-sheet/Code.gs` मधला पूर्ण मजकूर टाका.
3. **Deploy → New deployment → Web app**. Execute as: **Me**, Who has access: **Anyone**.
4. मिळालेला `/exec` पत्ता `config.js` मध्ये `SHEET_URL` ला द्या आणि push करा.

कोड बदलला तर **Deploy → Manage deployments → Edit → New version** करा, म्हणजे पत्ता तोच राहतो.

शेअर मध्ये लिंकचे नाव ठरवल्यावर दोन लिंक मिळतात: `#Jadhav-xxxxxx` फक्त पाहण्यासाठी आणि `#Jadhav-xxxxxxxxxx` बदलण्यासाठी. परवानगी Google Sheet च्या कोडमध्ये तपासली जाते.

## फाइल्स

| फाइल | काम |
| --- | --- |
| `index.html`, `style.css` | पान आणि रूप |
| `kin.js` | मराठी नात्यांचे गणित आणि चेहरे |
| `translit.js` | English अक्षरांतून मराठी, आणि दोन्ही लिपींत शोध |
| `app.js` | वंशावळ, फॉर्म, जतन, शेअर |
| `config.js` | Google Sheet चा पत्ता |
| `google-sheet/Code.gs` | Google Sheet मध्ये माहिती जतन करणारा कोड |

**या repo मध्ये कोणत्याही परिवाराची खरी माहिती टाकू नका.** नमुन्यातील साने परिवार काल्पनिक आहे.
