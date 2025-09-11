const axios = require('axios');

// SSE 이벤트 발행 테스트
async function publishSSEEvent() {
  try {
    console.log('🚀 SSE 이벤트 발행 테스트 시작...');
    
    const baseUrl = 'http://localhost:3001';
    const postId = 'test-post-123';
    
    // 1. 타임라인 이벤트 목록 조회
    console.log('📋 타임라인 이벤트 목록 조회...');
    const timelineResponse = await axios.get(`${baseUrl}/posts/${postId}/timeline`);
    console.log('✅ 타임라인 이벤트:', timelineResponse.data);
    
    // 2. SSE 연결 상태 확인
    console.log('📊 SSE 연결 상태 확인...');
    const statsResponse = await axios.get(`${baseUrl}/posts/${postId}/timeline/stats`);
    console.log('✅ SSE 연결 상태:', statsResponse.data);
    
    // 3. 테스트 이벤트 발행 (실제로는 다른 서비스에서 발행)
    console.log('📤 테스트 이벤트 발행...');
    console.log('💡 실제 이벤트는 포스트 생성, 수정, 상태 변경 시 자동으로 발행됩니다.');
    
    // 4. 5초마다 상태 확인
    const interval = setInterval(async () => {
      try {
        const stats = await axios.get(`${baseUrl}/posts/${postId}/timeline/stats`);
        console.log('📊 현재 SSE 연결 수:', stats.data.total);
      } catch (error) {
        console.error('❌ 상태 확인 오류:', error.message);
      }
    }, 5000);
    
    // 30초 후 종료
    setTimeout(() => {
      clearInterval(interval);
      console.log('⏰ 테스트 완료');
      process.exit(0);
    }, 30000);
    
  } catch (error) {
    console.error('❌ 테스트 오류:', error.message);
    if (error.response) {
      console.error('📊 응답 상태:', error.response.status);
      console.error('📄 응답 데이터:', error.response.data);
    }
  }
}

// 서버가 준비될 때까지 대기
async function waitForServer() {
  const maxRetries = 30;
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      await axios.get('http://localhost:3001/health');
      console.log('✅ 서버 준비 완료');
      await publishSSEEvent();
      return;
    } catch (error) {
      retries++;
      console.log(`⏳ 서버 준비 중... (${retries}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.error('❌ 서버 연결 실패');
  process.exit(1);
}

waitForServer();
