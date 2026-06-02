# jump_remote1

점핑배틀 고객용 예약 주문폼입니다.

`dalmook/reservation` 운영센터와 같은 NAS API로 예약을 직접 생성합니다.

## 설정

`config/default.json`에서 API 주소와 선택 항목을 관리합니다.

```json
{
  "apiBase": "https://jump.dalbong2.synology.me",
  "shopName": "점핑배틀",
  "publicReservationToken": ""
}
```

- `apiBase`: 예약 관리 시스템 API 주소
- `publicReservationToken`: NAS API의 `PUBLIC_RESERVATION_TOKEN`을 설정했을 때만 입력합니다. 관리자 토큰을 넣으면 안 됩니다.
- `rooms`: 원본 주문폼 기준 `C2`, `B1`, `C1`, `A1`을 사용합니다. 운영센터의 `room_id`와 맞춰야 합니다.
- `difficulties`: 원본 주문폼의 표시 순서를 따르되 API에는 운영센터 DB의 `difficulty_id`인 `키즈`, `베이직`, `여름`, `이지`, `우주`, `노말`, `산타`, `하드`, `챌린저`를 보냅니다.

## 전송 방식

폼 제출 시 아래 엔드포인트로 예약을 생성합니다.

```text
POST {apiBase}/api/public/reservations
```

전송 payload:

```json
{
  "date": "2026-06-02",
  "time": "14:20",
  "room_id": "C2",
  "difficulty_id": "베이직",
  "team_name": "점프스타",
  "adult_count": 1,
  "youth_count": 0,
  "phone": "010-0000-0000",
  "discount_amount": 0,
  "memo": "차량번호: 1234 / 주문폼 접수"
}
```

## 운영 주의

GitHub Pages처럼 HTTPS로 배포한 페이지에서 `http://` API를 호출하면 브라우저가 차단할 수 있습니다. 실제 운영 배포에서는 NAS API에 HTTPS reverse proxy를 붙이고 `apiBase`를 `https://...` 주소로 바꿔야 합니다.

운영 API 주소는 `https://jump.dalbong2.synology.me`입니다.
