dev:
	aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 762871078113.dkr.ecr.us-east-1.amazonaws.com
	docker build  --platform=linux/amd64 -t 762871078113.dkr.ecr.us-east-1.amazonaws.com/card-identifier/be:dev .
	docker push 762871078113.dkr.ecr.us-east-1.amazonaws.com/card-identifier/be:dev
prod:
	aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 762871078113.dkr.ecr.us-east-1.amazonaws.com
	docker build  --platform=linux/arm64 -t 762871078113.dkr.ecr.us-east-1.amazonaws.com/card-identifier/be:prod .
	docker push 762871078113.dkr.ecr.us-east-1.amazonaws.com/card-identifier/be:prod