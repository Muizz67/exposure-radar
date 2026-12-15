9 00 - 9 30
- Brainstorming with the team, deciding on what should we do.
- Design system architecture, tech stack, what should we focus

9 30 - 10 00
- Split work between us
- Design top 10 biggest policies affected calculation

10 00 - 11 00
Brainstorm with claude
```
/pstack:in-your-own-words  
  
INSTRUCTION:  
PROBLEM C · CATASTROPHE VIEW Exposure Radar BACKGROUND C A typhoon is heading for the coast. The manager asks: "If it hits, how much will we have to pay?" Nobody can answer quickly. The data is spread across many spreadsheets. Build a dashboard that answers: which policies are in danger, and how much money is at risk? Build A fake portfolio of 500 to 5,000 policies: ID, location, type (home, shop, car), value insured, country. A storm simulator: pick a typhoon centre and radius, or a flood zone, and see the affected policies. The dashboard shows Number of affected policies and total money at risk A breakdown by country, product type or city The top 10 biggest policies affected Must-have Event → API → Totals → Dashboard An API that calculates affected policies and totals for an event. A dashboard with at least one chart, one table and filters. Seed data big enough to need an efficient design. A 30-second page load is a failure. Bonus ideas A map with the policies and the storm circle. A what-if slider for the storm radius, numbers update live. An alert list of customers to warn first. Warn the manager when one city's exposure passes a threshold.  
  
MY NOTES:  
Problem Statement  
Manager : How much I have to pay if typhoon/flood hits?  
System Flow  
User pick typhoon/flood area -> render user data, policies affected, money at risk  
Page  
Simulator -> pick typhoon centre and radius, then show dashboard.  
Dashboard will present the simulator result  
Manager Dashboard

- Affected policies and total money at risk
- Breakdown country, product type or city
- Top 10 biggest policies affected
- Warn the manager when pass threshold

Tech Stack  
Angular (frontend), Rust (backend), redis (caching), json (db)  
Backend API

- Calculate policices
- Total for event

How to calculate policies

1. Check users properties. eg car, houses, etc
2. look which policy that generates the most amount of liability according to house, premium, etc.
```

It turns out as this [[SPEC]]

11 00 - 11 20
- pulled data from github
- Sync with spec and update spec
- Create prototype according to SPEC.md

```
read C:\Users\User\Downloads\Muizz\CHUBB Hackathon\Exposure Radar\SPEC.md.  
  
There is a dummy data created in this branch. use it  
  
Then, create prototype of this website according to SPEC.md
```

- User check if everything work as intended

11 20 - 11 40
- Check with QA - test need to be made
	- API related
	- 30 second page failure 
- Merge frontend and backend branch onto main
- Do testing using `/pstack:interrogate`

