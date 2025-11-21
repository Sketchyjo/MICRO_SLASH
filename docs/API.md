# API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

Admin endpoints require a JWT token in the `x-admin-token` header.

## Endpoints

### Match Management

#### Create Match
\`\`\`http
POST /matches/create
\`\`\`

**Request Body:**
\`\`\`json
{
  "matchId": 1,
  "player1": "0x...",
  "stakeAmount": "5000000000000000000",
  "gameMode": "SurveyClash",
  "seed": "12345678901234567890"
}
\`\`\`

**Response:**
\`\`\`json
{
  "matchId": 1,
  "player1": "0x...",
  "status": "Open",
  "questionId": "...",
  "gameMode": "SurveyClash"
}
\`\`\`

#### Join Match
\`\`\`http
POST /matches/join
\`\`\`

**Request Body:**
\`\`\`json
{
  "matchId": 1,
  "player2": "0x..."
}
\`\`\`

#### Get Match
\`\`\`http
GET /matches/:matchId?player=0x...
\`\`\`

**Response:**
\`\`\`json
{
  "matchId": 1,
  "player1": "0x...",
  "player2": "0x...",
  "status": "InProgress",
  "questionId": {
    "prompt": "Name something people do when they wake up",
    "category": "Daily Life"
  }
}
\`\`\`

#### Submit Score
\`\`\`http
POST /matches/submit
\`\`\`

**Request Body:**
\`\`\`json
{
  "matchId": 1,
  "player": "0x...",
  "submission": {
    "answer": "brush teeth",
    "timeTaken": 12500
  },
  "signature": "0x..."
}
\`\`\`

**Response:**
\`\`\`json
{
  "status": "Waiting for opponent",
  "score": 35
}
\`\`\`

OR (if both submitted):

\`\`\`json
{
  "status": "Resolved",
  "match": {
    "winner": "0x...",
    "player1Score": 78,
    "player2Score": 45,
    "txHash": "0x..."
  }
}
\`\`\`

### Game

#### Get Practice Question
\`\`\`http
GET /games/practice-question
\`\`\`

**Response:**
\`\`\`json
{
  "_id": "...",
  "prompt": "Name a red fruit",
  "category": "Food",
  "answers": [
    { "text": "Apple", "variations": ["apples"] },
    { "text": "Strawberry", "variations": ["strawberries"] }
  ]
}
\`\`\`

### Admin (Requires JWT Token)

#### Add Question
\`\`\`http
POST /admin/questions
Headers: { "x-admin-token": "your-jwt-token" }
\`\`\`

**Request Body:**
\`\`\`json
{
  "prompt": "Name something people do when they wake up",
  "category": "Daily Life",
  "answers": [
    {
      "text": "Brush teeth",
      "score": 35,
      "variations": ["brushing teeth", "brush"]
    },
    {
      "text": "Check phone",
      "score": 28,
      "variations": ["look at phone"]
    }
  ]
}
\`\`\`

#### Get All Questions
\`\`\`http
GET /admin/questions
Headers: { "x-admin-token": "your-jwt-token" }
\`\`\`

## Error Responses

All endpoints return errors in this format:

\`\`\`json
{
  "error": "Error message here"
}
\`\`\`

**Common Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Signature Verification

Submissions must be signed by the player. The backend verifies the signature using:

\`\`\`javascript
const recoveredAddress = ethers.verifyMessage(
  JSON.stringify(submission),
  signature
);
\`\`\`

Example signing (frontend):

\`\`\`javascript
const signer = await provider.getSigner();
const message = JSON.stringify(submission);
const signature = await signer.signMessage(message);
\`\`\`

## Rate Limiting

Currently no rate limiting implemented. Consider adding for production.

## WebSocket Support

Future enhancement: Real-time match updates via Socket.io.
