const fs = require('fs');
const path = require('path');

// Swagger JSON 파일 읽기
const swaggerDoc = JSON.parse(fs.readFileSync('swagger-api-docs.json', 'utf8'));

// Markdown 문서 생성 함수
function generateMarkdownDoc(swaggerDoc) {
  let markdown = `# API Documentation

## 기본 정보
- **API 버전**: ${swaggerDoc.info.version || '1.0.0'}
- **제목**: ${swaggerDoc.info.title || 'Blog Automation API'}
- **설명**: ${swaggerDoc.info.description || ''}
- **서버**: ${swaggerDoc.servers ? swaggerDoc.servers.map(s => s.url).join(', ') : 'http://localhost:3001'}

## 인증
모든 API는 Bearer Token 인증을 사용합니다.
\`\`\`
Authorization: Bearer <JWT_TOKEN>
\`\`\`

`;

  // 각 태그별로 API 그룹화
  const tags = swaggerDoc.tags || [];
  const paths = swaggerDoc.paths || {};

  // 태그별로 API 정리
  tags.forEach(tag => {
    markdown += `## ${tag.name}\n`;
    if (tag.description) {
      markdown += `${tag.description}\n\n`;
    }

    // 해당 태그의 API들 찾기
    Object.keys(paths).forEach(path => {
      Object.keys(paths[path]).forEach(method => {
        const operation = paths[path][method];
        if (operation.tags && operation.tags.includes(tag.name)) {
          markdown += generateOperationDoc(path, method.toUpperCase(), operation);
        }
      });
    });
    markdown += '\n';
  });

  // 태그가 없는 API들 처리
  Object.keys(paths).forEach(path => {
    Object.keys(paths[path]).forEach(method => {
      const operation = paths[path][method];
      if (!operation.tags || operation.tags.length === 0) {
        markdown += generateOperationDoc(path, method.toUpperCase(), operation);
      }
    });
  });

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
    doc += `#### 요청 파라미터\n`;
    operation.parameters.forEach(param => {
      doc += `- **${param.name}** (${param.in}): ${param.description || ''} ${param.required ? '(필수)' : '(선택)'}\n`;
    });
    doc += '\n';
  }

  // 요청 본문
  if (operation.requestBody) {
    doc += `#### 요청 본문\n`;
    const content = operation.requestBody.content;
    Object.keys(content).forEach(contentType => {
      doc += `**Content-Type**: ${contentType}\n\n`;
      if (content[contentType].schema) {
        doc += generateSchemaExample(content[contentType].schema);
      }
    });
    doc += '\n';
  }

  // 응답
  if (operation.responses) {
    doc += `#### 응답\n`;
    Object.keys(operation.responses).forEach(statusCode => {
      const response = operation.responses[statusCode];
      doc += `- **${statusCode}**: ${response.description || ''}\n`;
      
      if (response.content) {
        Object.keys(response.content).forEach(contentType => {
          if (response.content[contentType].schema) {
            doc += generateSchemaExample(response.content[contentType].schema, '  ');
          }
        });
      }
    });
    doc += '\n';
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
        exampleObj[prop] = 'string';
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

// 문서 생성 및 저장
const markdownDoc = generateMarkdownDoc(swaggerDoc);
fs.writeFileSync('API_DOCUMENTATION.md', markdownDoc, 'utf8');

console.log('API 문서가 성공적으로 생성되었습니다: API_DOCUMENTATION.md');
