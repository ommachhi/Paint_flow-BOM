from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os

from routers import ocr, match, describe
import scanner_service

app = FastAPI(title='PaintFlow AI Service', version='1.0.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get('AI_CORS_ORIGINS', '*')],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(ocr.router, prefix='')
app.include_router(match.router, prefix='')
app.include_router(describe.router, prefix='')
app.include_router(scanner_service.router, prefix='')


@app.get('/health')
def health():
    return {'status': 'ok'}


if __name__ == '__main__':
    uvicorn.run('main:app', host='127.0.0.1', port=int(os.environ.get('PORT', 8000)), reload=True)
