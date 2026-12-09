# 校園地標辨識模型

用 AMB82 專題的 393 張照片訓練（做法跟 Teachable Machine 一樣：MobileNet V2 抽特徵，再加一層分類）。

| 編號 | 類別 |
|---|---|
| 0 | 咖啡園 |
| 1 | 讀書明理做人石碑 |
| 2 | 校犬長毛紀念碑 |
| 3 | 有蛇出沒告示牌 |
| 4 | 紅色雕塑 |
| 5 | 其他（不是地標） |

## 結果

- 每類依拍攝順序留最後 20% 當驗證（80 張）：**80 張全對**。
- 遊戲裡的其他圖片（背景、角色場景）大多判成「其他」；開始畫面的背景圖誤判成告示牌，但分數只有 0.49。
  建議分數 **0.7 以上**才算認出地標。

## 檔案

| 檔案 | 說明 |
|---|---|
| `tf.min.js` | TensorFlow.js 4.22.0 |
| `mobilenet.min.js` | MobileNet 2.1.1（抽特徵用） |
| `mobilenet/` | MobileNet V2 的模型檔（約 14 MB，放在這裡就不用連 tfhub） |
| `landmark.json`、`landmark.weights.bin` | 訓練好的分類層 |

## 載入方式（全部超出 W8）

```js
// 一定要加 inputRange: [0, 1]，不然結果會錯
let net = await mobilenet.load({ version: 2, alpha: 1.0, modelUrl: "models/mobilenet/model.json", inputRange: [0, 1] });
let landmark = await tf.loadLayersModel("models/landmark.json");

let scores = landmark.predict(net.infer(img, true));   // 6 個分數，加起來是 1
```
