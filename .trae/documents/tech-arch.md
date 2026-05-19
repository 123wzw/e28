## 1. 架构设计

```mermaid
flowchart TB
    subgraph Frontend["前端 (React + Vite)"]
        Dashboard["监控仪表板"]
        TraceDetail["Trace 详情页"]
        FunctionList["函数列表页"]
        GanttChart["甘特图组件"]
    end
    
    subgraph Backend["后端 (Node.js + Express)"]
        OTelReceiver["OpenTelemetry 接收器"]
        TraceService["Trace 数据服务"]
        ColdStartAnalyzer["冷启动分析器"]
    end
    
    subgraph Data["数据存储"]
        MockDB["Mock 数据 (JSON)"]
    end
    
    subgraph External["外部服务"]
        Lambda["AWS Lambda"]
        OpenFaaS["OpenFaaS"]
    end
    
    Lambda -->|OTel Trace| OTelReceiver
    OpenFaaS -->|OTel Trace| OTelReceiver
    OTelReceiver --> TraceService
    TraceService --> ColdStartAnalyzer
    TraceService --> MockDB
    ColdStartAnalyzer --> MockDB
    Dashboard -->|HTTP API| TraceService
    TraceDetail -->|HTTP API| TraceService
    FunctionList -->|HTTP API| TraceService
    TraceDetail --> GanttChart
```

## 2. 技术描述
- 前端：React@18 + TypeScript + Vite + TailwindCSS@3 + Recharts
- 后端：Node.js + Express + OpenTelemetry SDK
- 数据存储：Mock JSON 数据（演示用）
- 甘特图：自定义 SVG 甘特图组件

## 3. 路由定义
| 路由 | 页面 | 用途 |
|-------|------|---------|
| / | 监控仪表板 | 展示整体性能概览和统计 |
| /functions | 函数列表 | 展示所有函数及性能指标 |
| /trace/:traceId | Trace 详情 | 展示单个 Trace 的甘特图和详情 |

## 4. API 定义

### 4.1 TypeScript 类型定义

```typescript
// Span 类型
interface Span {
  id: string;
  traceId: string;
  parentId?: string;
  name: string;
  serviceName: string;
  startTime: number;
  endTime: number;
  duration: number;
  isColdStart: boolean;
  coldStartDuration?: number;
  attributes: Record<string, string>;
}

// Trace 类型
interface Trace {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  spans: Span[];
  rootService: string;
  hasColdStart: boolean;
  totalColdStartDuration: number;
}

// 函数统计类型
interface FunctionStats {
  name: string;
  totalInvocations: number;
  coldStartCount: number;
  coldStartRate: number;
  avgDuration: number;
  avgColdStartDuration: number;
  lastInvocation: number;
}

// 仪表板统计
interface DashboardStats {
  totalInvocations: number;
  totalTraces: number;
  coldStartRate: number;
  avgDuration: number;
  functions: number;
  recentTraces: Trace[];
  coldStartTrend: { time: string; count: number }[];
}
```

### 4.2 API 端点

```typescript
// GET /api/stats - 获取仪表板统计
GET /api/stats → { data: DashboardStats }

// GET /api/functions - 获取函数列表
GET /api/functions → { data: FunctionStats[] }

// GET /api/functions/:name - 获取单个函数详情
GET /api/functions/:name → { data: FunctionStats & { traces: Trace[] } }

// GET /api/traces - 获取 Trace 列表
GET /api/traces → { data: Trace[] }

// GET /api/traces/:traceId - 获取单个 Trace 详情
GET /api/traces/:traceId → { data: Trace }

// POST /api/v1/traces - OpenTelemetry Trace 接收端点
POST /api/v1/traces → { status: 'ok' }
```

## 5. 服务器架构图

```mermaid
flowchart LR
    Client["前端客户端"] --> HTTP["HTTP 服务器"]
    HTTP --> Controller["API Controller"]
    Controller --> Service["Trace Service"]
    Service --> Analyzer["Cold Start Analyzer"]
    Service --> Repository["Data Repository"]
    Repository --> MockDB["Mock JSON DB"]
    OTel["OTel Collector"] --> Receiver["OTel Receiver"]
    Receiver --> Service
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    TRACE {
        string id PK
        number startTime
        number endTime
        number duration
        string rootService
        boolean hasColdStart
        number totalColdStartDuration
    }
    
    SPAN {
        string id PK
        string traceId FK
        string parentId
        string name
        string serviceName
        number startTime
        number endTime
        number duration
        boolean isColdStart
        number coldStartDuration
        json attributes
    }
    
    FUNCTION {
        string name PK
        number totalInvocations
        number coldStartCount
        number avgDuration
        number avgColdStartDuration
        number lastInvocation
    }
    
    TRACE ||--o{ SPAN : contains
    FUNCTION ||--o{ TRACE : generates
```
