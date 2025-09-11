const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY 환경변수가 필요합니다.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function resetDatabase() {
  try {
    console.log('데이터베이스 초기화 시작...');

    // 모든 테이블 삭제 (외래키 제약조건 때문에 순서 중요)
    const tables = [
      'post_timeline_events',
      'jobs', 
      'workspace_members',
      'posts',
      'channels',
      'users',
      'workspaces'
    ];

    for (const table of tables) {
      console.log(`${table} 테이블 삭제 중...`);
      const { error } = await supabase.rpc('exec_sql', {
        sql: `DROP TABLE IF EXISTS ${table} CASCADE;`
      });
      
      if (error) {
        console.log(`${table} 테이블 삭제 중 오류 (무시):`, error.message);
      } else {
        console.log(`✅ ${table} 테이블 삭제 완료`);
      }
    }

    // 모든 enum 타입 삭제
    const enums = [
      'event_type',
      'job_type', 
      'job_status',
      'workspace_role',
      'user_role',
      'content_status',
      'status',
      'platform',
      'channel_status',
      'channel_platform'
    ];

    for (const enumType of enums) {
      console.log(`${enumType} enum 타입 삭제 중...`);
      const { error } = await supabase.rpc('exec_sql', {
        sql: `DROP TYPE IF EXISTS ${enumType} CASCADE;`
      });
      
      if (error) {
        console.log(`${enumType} enum 타입 삭제 중 오류 (무시):`, error.message);
      } else {
        console.log(`✅ ${enumType} enum 타입 삭제 완료`);
      }
    }

    console.log('✅ 데이터베이스 초기화 완료!');
    
  } catch (error) {
    console.error('❌ 데이터베이스 초기화 실패:', error);
    process.exit(1);
  }
}

resetDatabase();