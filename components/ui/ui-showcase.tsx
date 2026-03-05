/**
 * UI Component Showcase
 * Atlassian Design System inspired components demonstration
 */

'use client';

import { Button } from './button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';
import { Badge } from './badge';
import { Alert, AlertDescription, AlertTitle } from './alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { 
  Check, 
  X, 
  AlertTriangle, 
  Info, 
  ArrowRight,
  Download,
  Settings,
  User,
  Mail,
  Lock,
  Search,
  Filter,
  MoreHorizontal
} from 'lucide-react';

export function UIShowcase() {
  return (
    <div className="space-y-8 p-8 bg-neutral-100 min-h-screen">
      {/* Typography */}
      <Card>
        <CardHeader>
          <CardTitle>Typography</CardTitle>
          <CardDescription>Atlassian-inspired text hierarchy</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <h1 className="text-4xl font-bold text-neutral-900">Heading 1</h1>
          <h2 className="text-3xl font-semibold text-neutral-900">Heading 2</h2>
          <h3 className="text-2xl font-semibold text-neutral-900">Heading 3</h3>
          <h4 className="text-xl font-medium text-neutral-900">Heading 4</h4>
          <p className="text-base text-neutral-900">Body text - Regular paragraph content</p>
          <p className="text-sm text-neutral-600">Secondary text - Supporting information</p>
          <p className="text-xs text-neutral-500">Caption text - Additional context</p>
        </CardContent>
      </Card>

      {/* Buttons */}
      <Card>
        <CardHeader>
          <CardTitle>Buttons</CardTitle>
          <CardDescription>Interactive elements with various states</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button>Primary Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="link">Link Button</Button>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <Button size="sm">Small</Button>
            <Button size="default">Default</Button>
            <Button size="lg">Large</Button>
            <Button size="icon"><Settings className="h-4 w-4" /></Button>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <Button disabled>Disabled</Button>
            <Button className="w-full">Full Width Button</Button>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <Button>
              <Mail className="mr-2 h-4 w-4" />
              With Icon
            </Button>
            <Button>
              Next Step
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Form Elements */}
      <Card>
        <CardHeader>
          <CardTitle>Form Elements</CardTitle>
          <CardDescription>Input fields and form controls</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" placeholder="name@example.com" />
            <p className="text-sm text-neutral-600">We&apos;ll never share your email</p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" placeholder="Enter your password" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-600" />
              <Input id="search" className="pl-10" placeholder="Search..." />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bug">Bug</SelectItem>
                <SelectItem value="feature">Feature</SelectItem>
                <SelectItem value="improvement">Improvement</SelectItem>
                <SelectItem value="documentation">Documentation</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              placeholder="Provide a detailed description..."
              className="min-h-[120px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader>
          <CardTitle>Badges</CardTitle>
          <CardDescription>Status indicators and labels</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4">
            <Badge variant="success">
              <Check className="mr-1 h-3 w-3" />
              Completed
            </Badge>
            <Badge variant="warning">
              <AlertTriangle className="mr-1 h-3 w-3" />
              In Progress
            </Badge>
            <Badge variant="destructive">
              <X className="mr-1 h-3 w-3" />
              Failed
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Alerts</CardTitle>
          <CardDescription>Contextual feedback messages</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Default Alert</AlertTitle>
            <AlertDescription>
              This is a default alert message with some additional information.
            </AlertDescription>
          </Alert>
          
          <Alert variant="info">
            <Info className="h-4 w-4" />
            <AlertTitle>Information</AlertTitle>
            <AlertDescription>
              This change will take effect after you restart the application.
            </AlertDescription>
          </Alert>
          
          <Alert variant="success">
            <Check className="h-4 w-4" />
            <AlertTitle>Success!</AlertTitle>
            <AlertDescription>
              Your changes have been saved successfully.
            </AlertDescription>
          </Alert>
          
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              This action may affect other users. Please proceed with caution.
            </AlertDescription>
          </Alert>
          
          <Alert variant="destructive">
            <X className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              There was a problem processing your request. Please try again.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Basic Card</CardTitle>
            <CardDescription>Simple card layout</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-600">
              Cards are used to group related information and actions.
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-blue-600 border-2">
          <CardHeader>
            <CardTitle>Highlighted Card</CardTitle>
            <CardDescription>With custom border</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-600">
              This card has a blue border to draw attention.
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Interactive Card</CardTitle>
            <CardDescription>With actions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-600 mb-4">
              Cards can contain interactive elements.
            </p>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="ghost" size="sm">Cancel</Button>
            <Button size="sm">Continue</Button>
          </CardFooter>
        </Card>
      </div>

      {/* Complex Form Example */}
      <Card>
        <CardHeader>
          <CardTitle>Create New Analysis</CardTitle>
          <CardDescription>
            Start a new 5-Why analysis with AI assistance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Select>
                <SelectTrigger id="industry">
                  <SelectValue placeholder="Select your industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="technology">Technology</SelectItem>
                  <SelectItem value="healthcare">Healthcare</SelectItem>
                  <SelectItem value="retail">Retail</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="severity">Severity</Label>
              <Select>
                <SelectTrigger id="severity">
                  <SelectValue placeholder="Select severity level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="problem">Problem Description</Label>
            <Textarea 
              id="problem"
              placeholder="Describe the problem you want to analyze..."
              className="min-h-[100px]"
            />
          </div>
          
          <Alert variant="info">
            <Info className="h-4 w-4" />
            <AlertDescription>
              AI will analyze your problem and suggest potential root causes using the 5-Why methodology.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline">
            Save as Draft
          </Button>
          <Button>
            Start Analysis
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}