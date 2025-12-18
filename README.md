# ABEL Workflow Template Builder

A comprehensive workflow automation system for managing health counseling service templates across multiple business models and products. This tool allows you to build reusable workflow templates that define service requirements, schedules, and delivery patterns for health counseling services.

## Features

### Core Functionality
- **Business Model Selection**: Choose from different business models (Bedrift, ABEL Onsite, Executive Health, etc.)
- **Product Configuration**: Select products with defined frequencies (Weekly, Bi-Weekly, Monthly, Quarterly, Semi-year, Annual)
- **Workflow Template Builder**: Create reusable workflow templates for each business model + product combination
- **Visual Flow Diagram**: Interactive React Flow diagram showing workflow patterns with drag-and-drop support
- **Dynamic Threshold System**: Configure starting workflows based on sub-division thresholds (days, weeks, months) with comparison operators (≥, ≤, >, <, =)

### Workflow Types
- **Recurring Workflows**: Standard weekly patterns that repeat
- **Starting Workflows**: Conditional first-week workflows based on days/weeks remaining in the period
- **Workflow Connections**: Starting workflows can connect to recurring workflows for seamless transitions

### Service Requirements
- **Multiple Service Types**: Video calls, in-person meetings, physical therapy, journal notes, app workouts, messages, notifications, assessments, and custom types
- **Flexible Configuration**: 
  - Duration settings (for timed services)
  - Exact count or range (e.g., 1-3 workouts)
  - Custom fields for specialized requirements
- **Week-based Scheduling**: Monday-Sunday week structure for all workflow steps

### Advanced Features
- **Diagram Persistence**: Node positions, sizes, and custom connections are saved and restored
- **Frequency Sub-divisions**: Automatic mapping of frequencies to sub-divisions (Weekly → Days, Monthly → Weeks, etc.)
- **Threshold Conditions**: Dynamic matching of starting workflows based on remaining time in period
- **LocalStorage Persistence**: All workflows automatically saved with intelligent storage management

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Usage

### Creating Workflow Templates

1. **Select Business Model**: Choose a business model from the available options
2. **Select Product**: Choose a product associated with the selected business model
3. **Create Workflow**: 
   - Enter a workflow name (or it will be auto-generated)
   - Choose workflow type: Recurring or Starting
   - For Starting workflows: Configure threshold conditions (operator, value, sub-division)
   - Connect starting workflows to recurring workflows
4. **Add Steps**: 
   - Add workflow steps (Week 1, Week 2, etc.)
   - Configure reminder days before week end
   - Set assignee roles
5. **Add Requirements**: 
   - Add service requirements to each step
   - Configure duration, counts, or ranges based on service type
   - Add custom fields as needed
6. **Visualize**: View the interactive flow diagram showing all workflows and connections

### Example Workflow Template

For a "Bedrift - Weekly" product:

**Recurring Workflow:**
- **Week 1**: 1x Video call (15 min) + 1x Journal note + 1-3 App workouts
- **Week 2**: 1x Video call (15 min) + 1x Journal note + 1-3 App workouts
- Continues weekly...

**Starting Workflow (≥3 days):**
- **Week 1**: Adjusted requirements for partial week
- Connects to → Recurring Workflow

### Frequency Configuration

The system supports the following frequencies with their sub-divisions:

| Frequency | Sub-division |
|-----------|--------------|
| Weekly | Days |
| Monthly | Weeks |
| Quarterly | Weeks |
| Semi-year | Weeks |
| Annual | Weeks |

## Technology Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **React Flow** - Interactive flow diagrams
- **Zustand** - State management
- **Lucide React** - Icon library
- **date-fns** - Date utilities

## Project Structure

```
src/
  components/
    BusinessModelSelector.tsx    # Business model selection UI
    ProductSelector.tsx          # Product selection UI
    WorkflowBuilder.tsx          # Main workflow editing interface
    WorkflowFlowDiagram.tsx     # React Flow diagram visualization
    ReminderPanel.tsx            # Reminder display (for future use)
  types.ts                       # TypeScript type definitions
  store.ts                       # Zustand state management
  utils/
    storage.ts                   # LocalStorage persistence with cleanup
    reminders.ts                 # Reminder calculation utilities
    frequencyConfig.ts           # Frequency to sub-division mapping
    thresholdEvaluator.ts        # Threshold condition evaluation
  App.tsx                        # Main application component
  main.tsx                       # Application entry point
```

## Design

The application follows ABEL Helse's professional design system with:
- Clean, modern UI with professional blue color scheme
- Spacious layout with ample whitespace
- Consistent typography and spacing
- Accessible color contrasts
- Responsive design patterns

## Data Model

### Workflow Structure
- Each workflow is unique to a `businessModelId` + `productId` combination
- Workflows can be either `recurring` or `starting` type
- Starting workflows include threshold conditions and connection to recurring workflows
- Diagram layouts are persisted per workflow

### Workflow Steps
- Steps are organized by week number (Monday-Sunday weeks)
- Each step contains multiple service requirements
- Steps can have reminder configurations and assignee roles

### Service Requirements
- Flexible requirement types with type-specific configurations
- Support for durations, exact counts, and ranges
- Custom fields for extensibility

## License

Private - ABEL Helse

## Repository

[GitHub Repository](https://github.com/ridge-robinson/workflow-scheduler)

