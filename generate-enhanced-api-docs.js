const fs = require('fs');
const path = require('path');

// Swagger JSON 파일 읽기
const swaggerDoc = JSON.parse(fs.readFileSync('swagger-api-docs.json', 'utf8'));

// Markdown 문서 생성 함수
function generateMarkdownDoc(swaggerDoc) {
  let markdown = `# Blog Automation API Documentation

## 📋 기본 정보
- **API 버전**: ${swaggerDoc.info.version || '1.0.0'}
- **제목**: ${swaggerDoc.info.title || 'Blog Automation API'}
- **설명**: ${swaggerDoc.info.description || '블로그 자동화 백엔드 API'}
- **서버**: ${swaggerDoc.servers ? swaggerDoc.servers.map(s => s.url).join(', ') : 'http://localhost:3001'}
- **생성일**: ${new Date().toISOString().split('T')[0]}

## 🔐 인증
모든 API는 Bearer Token 인증을 사용합니다.
\`\`\`http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
\`\`\`

## 📚 API 목록

`;

  // 각 태그별로 API 그룹화
  const tags = swaggerDoc.tags || [];
  const paths = swaggerDoc.paths || {};

  // 태그별로 API 정리
  tags.forEach(tag => {
    markdown += `## ${tag.name}\n`;
    if (tag.description) {
      markdown += `> ${tag.description}\n\n`;
    }

    // 해당 태그의 API들 찾기
    const tagApis = [];
    Object.keys(paths).forEach(path => {
      Object.keys(paths[path]).forEach(method => {
        const operation = paths[path][method];
        if (operation.tags && operation.tags.includes(tag.name)) {
          tagApis.push({ path, method: method.toUpperCase(), operation });
        }
      });
    });

    // API를 경로별로 정렬
    tagApis.sort((a, b) => a.path.localeCompare(b.path));

    tagApis.forEach(({ path, method, operation }) => {
      markdown += generateOperationDoc(path, method, operation);
    });
    markdown += '\n---\n\n';
  });

  // 태그가 없는 API들 처리
  const untaggedApis = [];
  Object.keys(paths).forEach(path => {
    Object.keys(paths[path]).forEach(method => {
      const operation = paths[path][method];
      if (!operation.tags || operation.tags.length === 0) {
        untaggedApis.push({ path, method: method.toUpperCase(), operation });
      }
    });
  });

  if (untaggedApis.length > 0) {
    markdown += `## 기타 API\n\n`;
    untaggedApis.forEach(({ path, method, operation }) => {
      markdown += generateOperationDoc(path, method, operation);
    });
  }

  // 스키마 정의 추가
  if (swaggerDoc.components && swaggerDoc.components.schemas) {
    markdown += `## 📖 데이터 모델\n\n`;
    Object.keys(swaggerDoc.components.schemas).forEach(schemaName => {
      const schema = swaggerDoc.components.schemas[schemaName];
      markdown += generateSchemaDoc(schemaName, schema);
    });
  }

  return markdown;
}

// 개별 API 문서 생성 함수
function generateOperationDoc(path, method, operation) {
  let doc = `### ${method} ${path}\n`;
  
  if (operation.summary) {
    doc += `**${operation.summary}**\n\n`;
  }
  
  if (operation.description) {
    doc += `${operation.description}\n\n`;
  }

  // 요청 파라미터
  if (operation.parameters && operation.parameters.length > 0) {
    doc += `#### 📥 요청 파라미터\n`;
    doc += `| 파라미터 | 위치 | 타입 | 필수 | 설명 |\n`;
    doc += `|----------|------|------|------|------|\n`;
    operation.parameters.forEach(param => {
      doc += `| ${param.name} | ${param.in} | ${param.schema?.type || 'string'} | ${param.required ? '✅' : '❌'} | ${param.description || ''} |\n`;
    });
    doc += '\n';
  }

  // 요청 본문
  if (operation.requestBody) {
    doc += `#### 📤 요청 본문\n`;
    const content = operation.requestBody.content;
    Object.keys(content).forEach(contentType => {
      doc += `**Content-Type**: \`${contentType}\`\n\n`;
      if (content[contentType].schema) {
        doc += generateSchemaExample(content[contentType].schema, '');
      }
    });
    doc += '\n';
  }

  // 응답
  if (operation.responses) {
    doc += `#### 📨 응답\n`;
    Object.keys(operation.responses).forEach(statusCode => {
      const response = operation.responses[statusCode];
      const statusEmoji = getStatusEmoji(statusCode);
      doc += `##### ${statusEmoji} ${statusCode} ${response.description || ''}\n`;
      
      if (response.content) {
        Object.keys(response.content).forEach(contentType => {
          if (response.content[contentType].schema) {
            doc += generateSchemaExample(response.content[contentType].schema, '');
          }
        });
      }
      doc += '\n';
    });
  }

  return doc;
}

// 스키마 예시 생성 함수
function generateSchemaExample(schema, indent = '') {
  if (!schema) return '';
  
  let example = '';
  
  if (schema.example) {
    example += `${indent}\`\`\`json\n${indent}${JSON.stringify(schema.example, null, 2)}\n${indent}\`\`\`\n`;
  } else if (schema.properties) {
    const exampleObj = {};
    Object.keys(schema.properties).forEach(prop => {
      const propSchema = schema.properties[prop];
      if (propSchema.example !== undefined) {
        exampleObj[prop] = propSchema.example;
      } else if (propSchema.type === 'string') {
        exampleObj[prop] = propSchema.enum ? propSchema.enum[0] : 'string';
      } else if (propSchema.type === 'number') {
        exampleObj[prop] = 0;
      } else if (propSchema.type === 'boolean') {
        exampleObj[prop] = true;
      } else if (propSchema.type === 'array') {
        exampleObj[prop] = [];
      } else if (propSchema.type === 'object') {
        exampleObj[prop] = {};
      }
    });
    example += `${indent}\`\`\`json\n${indent}${JSON.stringify(exampleObj, null, 2)}\n${indent}\`\`\`\n`;
  }
  
  return example;
}

// 스키마 문서 생성 함수
function generateSchemaDoc(schemaName, schema) {
  let doc = `### ${schemaName}\n`;
  
  if (schema.description) {
    doc += `${schema.description}\n\n`;
  }
  
  if (schema.properties) {
    doc += `#### 속성\n`;
    doc += `| 속성 | 타입 | 필수 | 설명 |\n`;
    doc += `|------|------|------|------|\n`;
    Object.keys(schema.properties).forEach(prop => {
      const propSchema = schema.properties[prop];
      doc += `| ${prop} | ${propSchema.type || 'any'} | ${schema.required?.includes(prop) ? '✅' : '❌'} | ${propSchema.description || ''} |\n`;
    });
    doc += '\n';
  }
  
  return doc;
}

// 상태 코드 이모지 함수
function getStatusEmoji(statusCode) {
  const code = parseInt(statusCode);
  if (code >= 200 && code < 300) return '✅';
  if (code >= 300 && code < 400) return '🔄';
  if (code >= 400 && code < 500) return '❌';
  if (code >= 500) return '💥';
  return '📝';
}

// 문서 생성 및 저장
const markdownDoc = generateMarkdownDoc(swaggerDoc);
fs.writeFileSync('API_DOCUMENTATION.md', markdownDoc, 'utf8');

console.log('✅ 향상된 API 문서가 성공적으로 생성되었습니다: API_DOCUMENTATION.md');
console.log('📄 문서 크기:', Math.round(fs.statSync('API_DOCUMENTATION.md').size / 1024), 'KB');
