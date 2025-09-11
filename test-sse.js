const EventSource = require('eventsource');

// SSE 테스트 함수
function testSSE() {
  console.log('🚀 SSE 테스트 시작...');
  
  // 테스트용 postId
  const postId = 'test-post-123';
  const sseUrl = `http://localhost:3001/posts/${postId}/timeline/stream`;
  
  console.log(`📡 연결 시도: ${sseUrl}`);
  
  // EventSource로 SSE 연결
  const eventSource = new EventSource(sseUrl);
  
  // 연결 성공
  eventSource.onopen = function(event) {
    console.log('✅ SSE 연결 성공!');
    console.log('📊 연결 상태:', eventSource.readyState);
  };
  
  // 메시지 수신
  eventSource.onmessage = function(event) {
    console.log('📨 메시지 수신:', event.data);
    console.log('🆔 이벤트 ID:', event.lastEventId);
    console.log('⏰ 타임스탬프:', new Date().toISOString());
    console.log('---');
  };
  
  // 에러 처리
  eventSource.onerror = function(event) {
    console.error('❌ SSE 연결 오류:', event);
    console.log('📊 연결 상태:', eventSource.readyState);
  };
  
  // 30초 후 연결 종료
  setTimeout(() => {
    console.log('⏰ 30초 후 연결 종료');
    eventSource.close();
    process.exit(0);
  }, 30000);
}

// 서버가 준비될 때까지 대기
function waitForServer() {
  const http = require('http');
  
  const checkServer = () => {
    const req = http.get('http://localhost:3001/health', (res) => {
      if (res.statusCode === 200) {
        console.log('✅ 서버 준비 완료');
        testSSE();
      } else {
        console.log('⏳ 서버 준비 중...');
        setTimeout(checkServer, 2000);
      }
    });
    
    req.on('error', () => {
      console.log('⏳ 서버 준비 중...');
      setTimeout(checkServer, 2000);
    });
  };
  
  checkServer();
}

waitForServer();
