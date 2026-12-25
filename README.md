# वंशावळ

कोणताही परिवार आपली वंशावळ बनवू शकतो: नावे जोडणे, बदलणे, कोण कोणाचे काय लागते ते पाहणे, आणि चूक झाली तर बदल परत करणे. मोबाइलसाठी बनवलेले. कोणतेही build लागत नाही.

## GitHub Pages वर सुरू करणे

Settings → Pages → Source: **Deploy from a branch** → Branch: **main**, folder **/ (root)** → Save.

## सगळ्यांसाठी शेअरिंग सुरू करणे (Firebase)

`config.js` रिकामे असेपर्यंत वंशावळ फक्त वापरणाऱ्याच्या फोनमध्ये जतन होते. सगळ्यांनी एकच झाड बदलण्यासाठी:

1. [console.firebase.google.com](https://console.firebase.google.com) वर नवीन project बनवा.
2. **Realtime Database** → Create Database → locked mode.
3. **Rules** मध्ये `database.rules.json` मधला मजकूर टाका → Publish.
4. Database चा पत्ता `config.js` मध्ये `FIREBASE_URL` ला द्या आणि push करा.

प्रत्येक वंशावळीला 22 अक्षरांची गुप्त लिंक मिळते. लिंक ज्याच्याकडे आहे तो झाड पाहू आणि बदलू शकतो.

## फाइल्स

| फाइल | काम |
| --- | --- |
| `index.html`, `style.css` | पान आणि रूप |
| `kin.js` | मराठी नात्यांचे गणित आणि चेहरे |
| `app.js` | झाड, फॉर्म, जतन, शेअर |
| `config.js` | Firebase चा पत्ता |
| `database.rules.json` | Database चे नियम |

**या repo मध्ये कोणत्याही परिवाराची खरी माहिती टाकू नका.** नमुन्यातील साने परिवार काल्पनिक आहे.
