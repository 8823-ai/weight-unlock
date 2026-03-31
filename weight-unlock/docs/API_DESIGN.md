# WeightUnlock — API設計（将来版）

## 認証フロー（ゲーム連携）

```
1. ユーザーが「ゲーム連携」ボタンをタップ
2. WeightUnlock → ゲーム会社のOAuth認証画面にリダイレクト
3. ユーザーが認可
4. アクセストークンをWeightUnlockが取得・保管
5. 閾値達成時にWeightUnlockがゲーム会社APIに課金解放を通知
```

---

## WeightUnlock API エンドポイント設計

### 体重記録
```
POST /api/v1/weight
{
  "user_id": "string",
  "weight": 103.5,
  "recorded_at": "2026-03-31T07:00:00Z"
}
```

### マイルストーン確認
```
GET /api/v1/milestones/{user_id}

Response:
{
  "unlocked": [100, 95],
  "next": { "weight": 90, "reward": "ダイヤ×5" },
  "streak": 7
}
```

### 課金権確認
```
GET /api/v1/unlock-status/{user_id}

Response:
{
  "available_budget": 1500,
  "unlocked_at": "2026-03-28T00:00:00Z",
  "milestone_weight": 95,
  "expires_at": "2026-04-28T00:00:00Z"
}
```

---

## スマート体重計連携（v1）

### Withings API
```javascript
// OAuth2.0認証後
GET https://wbsapi.withings.net/measure
  ?action=getmeas
  &meastypes=1  // 体重
  &startdate={unix_timestamp}
  &enddate={unix_timestamp}
```

### Google Fit API
```javascript
GET https://www.googleapis.com/fitness/v1/users/me/dataSources
  /derived:com.google.weight:com.google.android.gms:merge_weight
  /datasets/{startTimeNanos}-{endTimeNanos}
```

---

## 課金解放の計算ロジック

```javascript
function calcUnlockBudget(startWeight, currentWeight, ratePerKg = 500) {
  const lost = startWeight - currentWeight;
  if (lost <= 0) return 0;
  
  // マイルストーンごとにボーナス
  const milestones = [100, 95, 90, 85, 80, 75, 72];
  const reachedMilestones = milestones.filter(m => currentWeight <= m);
  const milestoneBonus = reachedMilestones.length * 500;
  
  return Math.floor(lost * ratePerKg) + milestoneBonus;
}

// 例: 105kg → 95kg（-10kg）+ マイルストーン2つ
// = 10 × 500 + 2 × 500 = 6,000円の課金権解放
```

---

## データスキーマ（Supabase想定）

```sql
-- ユーザー
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  start_weight DECIMAL(5,2) NOT NULL,
  goal_weight DECIMAL(5,2) NOT NULL,
  rate_per_kg INTEGER DEFAULT 500
);

-- 体重記録
CREATE TABLE weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  weight DECIMAL(5,2) NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- マイルストーン達成履歴
CREATE TABLE milestone_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  milestone_weight DECIMAL(5,2) NOT NULL,
  achieved_at TIMESTAMPTZ DEFAULT NOW(),
  reward_claimed BOOLEAN DEFAULT FALSE
);

-- ゲーム連携
CREATE TABLE game_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  game_platform VARCHAR(50) NOT NULL,
  access_token TEXT,
  connected_at TIMESTAMPTZ DEFAULT NOW()
);
```
